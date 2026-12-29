import assert from 'node:assert/strict';
import test from 'node:test';
import { discoverFixtures } from './auto-fixtures.mjs';

const now = Date.parse('2026-12-29T12:00Z');
const since = '2026-11-15';
const barcelona = { id: '83', displayName: 'Barcelona' };
const spain = { id: '164', displayName: 'Spain' };

// The results feed nests numeric scores; the corresponding summary uses strings.
function match({ id = '401882700', date = '2026-12-02T20:30Z', team = barcelona,
  opponent = { id: '1068', displayName: 'Atlético Madrid' }, slug = 'esp.1',
  stage = '2026-27 LALIGA', scores = [2, 1], away = false, selection = 'starting' } = {}) {
  const league = { slug, name: slug };
  const competitors = (away ? [opponent, team] : [team, opponent]).map((side, i) => ({
    team: side, homeAway: i === 0 ? 'home' : 'away', score: String(scores[i]),
  }));
  const game = { id, date, neutralSite: false, competitors,
    status: { type: { state: 'post', completed: true, name: 'STATUS_FULL_TIME' } } };
  const header = { id, league, timeValid: true, competitions: [game] };
  const roster = Array.from({ length: 21 }, (_, i) => ({ starter: i < 11, subbedIn: i === 11,
    athlete: { id: String(i + 1) } }));
  const index = { starting: 0, substitute: 11, unused: 12 }[selection];
  if (index !== undefined) roster[index].athlete.id = '362150';
  const event = structuredClone({ ...header, date, seasonType: { name: stage } });
  for (const side of event.competitions[0].competitors) {
    side.score = { value: Number(side.score), displayValue: side.score };
  }
  return { team, event, report: { header, rosters: [{ team, roster }] } };
}

function run(matches, options = {}) {
  async function request(url, init) {
    const { origin, pathname, searchParams } = new URL(url);
    assert.equal(origin, 'https://site.api.espn.com');
    assert.equal(init.redirect, 'error');
    assert.equal(init.headers, undefined);
    const id = pathname.match(/teams\/(83|164)\/schedule$/)?.[1];
    if (id) return Response.json({ team: { id }, events: matches.filter(m => m.team.id === id).map(m => m.event) });
    assert.ok(pathname.endsWith('/summary'));
    const m = matches.find(m => m.event.id === searchParams.get('event'));
    return m?.report ? Response.json(m.report) : new Response(null, { status: 503 });
  }
  return discoverFixtures({ now, since, request, ...options });
}

test('returns team-first finals in date order, including verified absences and the original ESPN report', async () => {
  const spainGame = match({ id: '401861175', team: spain, slug: 'uefa.nations', stage: 'League Phase',
    date: '2026-11-15T19:45Z', opponent: { id: '448', displayName: 'England' }, scores: [2, 3], selection: 'substitute' });
  spainGame.report.header.competitions[0].groups = { name: 'Group A3' };
  const club = match();
  const missed = match({ id: '401938080', slug: 'esp.copa_del_rey', stage: 'Round of 32',
    date: '2026-12-15T20:00Z', opponent: { id: '91', displayName: 'Real Zaragoza' },
    scores: [0, 3], away: true, selection: 'absent' });
  const results = await run([missed, club, spainGame]);
  assert.deepEqual(results.map(m => [m.date, m.opponent, m.participation, m.round, m.location, m.teamGoals]), [
    ['2026-11-15', 'England', 'substitute', 'League A', 'Home', 2],
    ['2026-12-02', 'Atletico Madrid', 'starting', undefined, 'Home', 2],
    ['2026-12-15', 'Real Zaragoza', 'absent', 'Round of 32', 'Away', 3],
  ]);
  assert.deepEqual(results[1], { team: 'Barcelona', opponent: 'Atletico Madrid', date: '2026-12-02',
    kickoff: '2026-12-02T20:30Z', competition: 'La Liga', location: 'Home', teamGoals: 2,
    opponentGoals: 1, espnId: club.event.id, report: club.report, participation: 'starting' });
});

test('does not request summaries for club friendlies, stale, future, postponed or live fixtures', async () => {
  const skip = [match({ slug: 'club.friendly' }), match({ slug: 'esp.joan_gamper' }),
    match({ date: '2026-11-14T23:59Z' }), match({ date: '2026-12-30T20:00Z' }), match(), match()];
  skip.at(-1).event.competitions[0].status.type.name = 'STATUS_POSTPONED';
  skip.at(-2).event.competitions[0].status.type.completed = false;
  for (const item of skip) delete item.report;
  assert.deepEqual(await run(skip), []);
});

test('waits two hours after kickoff and skips known rows without requesting a summary', async () => {
  const fixture = match();
  const ready = Date.parse(fixture.event.date) + 2 * 3600_000;
  assert.equal((await run([fixture], { now: ready })).length, 1);
  delete fixture.report;
  assert.deepEqual(await run([fixture], { now: ready - 1 }), []);
  const calls = [];
  const skip = (...key) => {
    calls.push(key);
    return true;
  };
  assert.deepEqual(await run([fixture], { skip }), []);
  assert.deepEqual(calls, [['Barcelona', '2026-12-02', 'Atletico Madrid', 'La Liga', '2-1']]);
});

test('only explicit error handling permits discovery to continue after a bad report', async () => {
  const broken = match();
  const later = match({ id: '401882783', date: '2026-12-05T20:00Z' });
  const errors = [];
  const onError = (id, error) => errors.push({ id, error });
  for (const bad of [{ header: { id: 'private response text' } }, null]) {
    broken.report = bad;
    await assert.rejects(run([broken, later]), /ESPN/);
    assert.deepEqual((await run([broken, later], { onError })).map(r => r.espnId), ['401882783']);
  }
  assert.equal(errors.length, 2);
  for (const { id, error } of errors) {
    assert.equal(id, '401882700');
    assert.ok(error instanceof Error);
    assert.match(error.message, /ESPN/);
    assert.doesNotMatch(error.message, /private response text/);
  }
});

test('Spain friendlies count, but an incomplete roster never proves absence', async () => {
  const game = match({ team: spain, slug: 'fifa.friendly', selection: 'unused',
    opponent: { id: '211', displayName: 'Peru' } });
  game.report.gameInfo = { venue: { address: { country: 'Mexico' } } };
  const [result] = await run([game]);
  assert.equal(result.participation, 'unused');
  assert.equal(result.location, 'Neutral');
  assert.equal(result.round, 'Friendlies (M)');
  game.report.rosters[0].roster.length = 11;
  assert.equal((await run([game]))[0].participation, 'unknown');
});

test('the Nations League final records spot kicks separately from the score', async () => {
  const final = match({ team: spain, id: '723738', date: '2025-06-08T19:00Z', slug: 'uefa.nations',
    stage: 'Final', opponent: { id: '482', displayName: 'Portugal' }, away: true, scores: [2, 2] });
  for (const [event, schedule] of [[final.event, true], [final.report.header, false]]) {
    const game = event.competitions[0];
    game.status.type.name = 'STATUS_FINAL_PEN';
    game.competitors.forEach((side, i) => {
      side.winner = !i;
      (schedule ? side.score : side).shootoutScore = i ? 3 : 5;
    });
  }
  const options = { since: '2025-06-08' };
  const [result] = await run([final], options);
  assert.equal(result.shootoutOutcome, 'L');
  assert.equal(result.location, 'Neutral');
  assert.equal(result.opponentGoals, 2);
  final.report.header.competitions[0].competitors[0].winner = false;
  await assert.rejects(run([final], options), /shootout/i);
});

test('fails closed on an unavailable, stale or mismatched final', async () => {
  for (const change of [
    m => delete m.report,
    m => { m.report.header.id = '888'; },
    m => { m.report.header.competitions[0].date = '2026-12-03T20:30Z'; },
    m => { m.report.header.competitions[0].competitors[1].team.id = '999'; },
    m => { m.report.header.competitions[0].competitors[0].score = '0'; },
    m => { m.report.header.competitions[0].status.type.completed = false; },
    m => { m.report.header.league.slug = 'uefa.champions'; },
  ]) {
    const fixture = match();
    change(fixture);
    await assert.rejects(run([fixture]), /ESPN/);
  }
  await assert.rejects(run([match(), match()]), /duplicate/i);
  await assert.rejects(run([], { since: '2026-02-30' }), /since/i);
  await assert.rejects(run([], { request: async () => Response.json({ team: { id: '164' }, events: [] }) }), /schedule/i);
});
