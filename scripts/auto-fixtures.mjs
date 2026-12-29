import assert from 'node:assert/strict';
import { parseEventSummary, teams, validEventId } from '../src/app/lib/matchday.ts';

const base = 'https://site.api.espn.com/apis/site/v2/sports/soccer/all/';
const waitAfterKickoff = 2 * 3600_000;
const supported = {
  Barcelona: new Set(['esp.1', 'esp.copa_del_rey', 'esp.super_cup', 'uefa.champions']),
  Spain: new Set(['fifa.friendly', 'fifa.world', 'fifa.worldq.uefa', 'uefa.euro', 'uefa.euroq', 'uefa.nations']),
};
const aliases = new Map([
  ['Alaves', 'Deportivo Alaves'], ['Deportivo', 'Deportivo Coruna'], ['Deportivo La Coruna', 'Deportivo Coruna'],
  ['Real Betis', 'Betis'], ['Real Valladolid', 'Valladolid'], ['Athletic Bilbao', 'Athletic Club'],
  ['Racing Santander', 'R. Racing Club'], ['Feyenoord Rotterdam', 'Feyenoord'], ['Turkiye', 'Turkey'],
  ['Paris Saint-Germain', 'Paris S-G'], ['Borussia Dortmund', 'Dortmund'], ['Inter Milan', 'Inter'],
  ['Newcastle United', 'Newcastle'], ['Eintracht Frankfurt', 'Frankfurt'], ['FC Porto', 'Porto'],
  ['Royal Antwerp', 'Antwerp'], ['Shakhtar Donetsk', 'Shaktar'], ['Red Star Belgrade', 'Red Star'],
]);

export function archiveName(name) {
  assert.ok(name.length <= 120 && !/[<>\r\n]/u.test(name), 'Invalid ESPN opponent');
  const plain = name.normalize('NFD').replace(/\p{M}/gu, '');
  return aliases.get(plain) ?? plain;
}

function roundFor(competition, stage, game) {
  // ESPN's season label doesn't identify La Liga matchweeks; games can move.
  if (competition === 'La Liga') return;
  if (competition === 'Friendlies (M)') return competition;
  if (stage === 'League Phase' && competition === 'UEFA Nations League') {
    return /^Group A\d+$/.test(game.groups?.name) ? 'League A' : undefined;
  }
  if (competition === 'WCQ' && stage === 'Group Stage') return 'First Round';
  if (['Final', 'First Round', 'Second Round', 'Round of 16', 'Round of 32', 'League Phase'].includes(stage)) return stage;
  if (competition === 'FIFA World Cup') return ['Group Stage', 'Quarterfinals', 'Semifinals'].includes(stage) ? stage : undefined;
  if (stage === 'Group Stage') return 'Group stage';
  if (stage === 'Quarterfinals') return 'Quarter-finals';
  if (stage === 'Semifinals') return 'Semi-finals';
  if (stage === 'Knockout Round Playoffs') return 'Knockout phase play-offs';
}

function locationFor(competition, round, neutral, venue, home, opponent) {
  // ESPN uses nominal home/away even at centralised tournaments.
  if (neutral || ['FIFA World Cup', 'UEFA Euro', 'Supercopa de Espana'].includes(competition) ||
      round === 'Final' || (competition === 'UEFA Nations League' && round === 'Semi-finals') ||
      (competition === 'Friendlies (M)' && venue && venue !== 'Spain' && archiveName(venue) !== opponent)) return 'Neutral';
  return home ? 'Home' : 'Away';
}

async function get(request, path) {
  try {
    const result = await request(base + path, { redirect: 'error', signal: AbortSignal.timeout(10000) });
    if (result.ok) return await result.json();
  } catch { /* Do not log arbitrary upstream errors. */ }
  throw Error('ESPN unavailable: ' + path);
}

async function results(team, now, since, request) {
  const data = await get(request, 'teams/' + teams[team] + '/schedule');
  assert.ok(data?.team?.id === teams[team] && Array.isArray(data.events), 'Invalid ESPN schedule for ' + team);
  const rows = [];
  for (const event of data.events) {
    if (!supported[team].has(event?.league?.slug)) continue;
    const game = event.competitions?.[0];
    assert.ok(validEventId(event.id) && event.competitions?.length === 1 && game?.id === event.id &&
      Number.isFinite(Date.parse(game.date)), 'Invalid ESPN fixture');
    const kickoff = Date.parse(game.date);
    const status = game.status?.type;
    if (kickoff < since || now - kickoff < waitAfterKickoff || !status?.completed || status.state !== 'post' ||
        !/^STATUS_(?:FULL_TIME|FINAL(?:_AET|_PEN)?)$/.test(status.name)) continue;
    assert.ok(Array.isArray(game.competitors) && game.competitors.length === 2, 'Invalid ESPN sides');
    const competitors = game.competitors.map(side => ({ ...side, score: side.score?.displayValue }));
    const header = { ...event, competitions: [{ ...game, competitors }] };
    const scheduled = parseEventSummary({ header }, event.id, now);
    assert.ok(scheduled?.kind === 'final' && scheduled.fixture.team === team &&
      Date.parse(event.date) === kickoff, 'Invalid ESPN result ' + event.id);
    rows.push({ event, game, scheduled, kickoff });
  }
  return rows;
}

function shootout(game, summary, ownId) {
  const scores = summary.competitors.map(side => {
    const scheduled = game.competitors.find(c => c.team.id === side.team.id);
    const score = side.shootoutScore;
    assert.ok(Number.isSafeInteger(score) && score >= 0 && scheduled.score.shootoutScore === score &&
      scheduled.winner === side.winner, 'Invalid ESPN shootout');
    return score;
  });
  assert.ok(scores[0] !== scores[1] && summary.competitors.every((s, i) => s.winner === (scores[i] > scores[1 - i])),
    'Invalid ESPN shootout result');
  return summary.competitors.find(s => s.team.id === ownId).winner ? 'W' : 'L';
}

async function verifiedFixture({ event, game, scheduled, kickoff }, now, request) {
  const report = await get(request, 'summary?event=' + event.id);
  const result = parseEventSummary(report, event.id, now);
  const mismatch = 'ESPN final mismatch ' + event.id;
  assert.ok(result?.kind === 'final' && report.header.competitions.length === 1, mismatch);
  const { fixture, teamScore: teamGoals, opponentScore: opponentGoals, participation } = result;
  const { team, competition, home, away } = fixture;
  const summary = report.header.competitions[0];
  assert.ok(team === scheduled.fixture.team && Date.parse(fixture.kickoff) === kickoff &&
    report.header.league.slug === event.league.slug && summary.status.type.name === game.status.type.name &&
    home === scheduled.fixture.home && away === scheduled.fixture.away && summary.neutralSite === game.neutralSite &&
    teamGoals === scheduled.teamScore && opponentGoals === scheduled.opponentScore &&
    game.competitors.every(c => summary.competitors.some(s => s.team.id === c.team.id &&
      s.homeAway === c.homeAway && c.score.value === Number(s.score))), mismatch);
  const opponent = archiveName(home === team ? away : home);
  const round = roundFor(competition, event.seasonType?.name, summary);
  const location = locationFor(competition, round, summary.neutralSite, report.gameInfo?.venue?.address?.country,
    home === team, opponent);
  const row = { team, opponent, date: fixture.kickoff.slice(0, 10), kickoff: fixture.kickoff, competition, location,
    teamGoals, opponentGoals, espnId: event.id, report, participation };
  if (round) row.round = round;
  if (summary.status.type.name === 'STATUS_FINAL_PEN') {
    assert.equal(teamGoals, opponentGoals, 'Review two-leg ESPN shootout');
    row.shootoutOutcome = shootout(game, summary, teams[team]);
  }
  return row;
}

export async function discoverFixtures({ now, since, request = fetch, skip, onError }) {
  assert.ok(Number.isSafeInteger(now), 'Invalid now');
  const start = Date.parse(since);
  assert.ok(/^\d{4}-\d\d-\d\d$/.test(since) && Number.isFinite(start) &&
    new Date(start).toISOString().slice(0, 10) === since, 'Invalid since date');
  const boards = await Promise.all(Object.keys(teams).map(team => results(team, now, start, request)));
  const ordered = boards.flat().sort((a, b) => a.kickoff - b.kickoff);
  const seen = new Set();
  const matches = [];
  for (const candidate of ordered) {
    const { id } = candidate.event;
    assert.ok(!seen.has(id), 'Duplicate ESPN result ' + id);
    seen.add(id);
    const { fixture, teamScore, opponentScore } = candidate.scheduled;
    const { team, home, away, kickoff, competition } = fixture;
    const opponent = archiveName(home === team ? away : home);
    if (await skip?.(team, kickoff.slice(0, 10), opponent, competition, teamScore + '-' + opponentScore)) continue;
    try {
      matches.push(await verifiedFixture(candidate, now, request));
    } catch (error) {
      if (!onError) throw error;
      const reason = error.message.startsWith('ESPN unavailable:') ? 'unavailable' : 'invalid';
      await onError(id, new Error('ESPN summary ' + reason + ' for ' + id));
    }
  }
  return matches;
}
