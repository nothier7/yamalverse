import assert from 'node:assert/strict';
import test from 'node:test';
import { fotmobStats } from './auto-fotmob.mjs';

const fixture = {
  team: 'Barcelona', opponent: 'Atletico Madrid', date: '2026-12-02', kickoff: '2026-12-02T20:30:00Z',
  competition: 'La Liga', location: 'Home', teamGoals: 2, opponentGoals: 1,
};
const url = 'https://www.fotmob.com/match/5868237?player=1467236';
const id = 1467236;
const name = 'Lamine Yamal';
const metric = (key, value, type = 'integer') => ({ key, stat: { type, value } });
const html = pageProps => '<script id="__NEXT_DATA__" type="application/json">' +
  JSON.stringify({ props: { pageProps } }) + '</script>';

function replay() {
  const home = { id: 8634, name: 'Barcelona', score: 2 };
  const away = { id: 9906, name: 'Atlético Madrid', score: 1 };
  const status = { finished: true, utcTime: fixture.kickoff, scoreStr: '2 - 1' };
  const games = [{ id: 5868237, home, away, status }];
  const stats = {
    Goals: metric('goals', 1), Assists: metric('assists', 0), Fantasy: metric('fantasy_assists', 1),
    Recoveries: metric('recoveries', 2), Shots: metric('total_shots', 2), Target: metric('ShotsOnTarget', 1),
    Minutes: metric('minutes_played', 62), Passes: { key: 'accurate_passes', stat: { type: 'fractionWithPercentage', total: 18, value: 13 } },
    Blocks: metric('shot_blocks', 4), xG: metric('expected_goals', 0.9, 'double'),
    npxG: metric('expected_goals_non_penalty', 0.11, 'double'), xA: metric('expected_assists', 0.03, 'double'),
  };
  const shot = { playerId: id, teamId: home.id, period: 'FirstHalf', isOnTarget: true };
  const player = {
    id, name, optaId: '593109', teamName: home.name, teamId: home.id, positionId: 83, stats: [{ stats }],
    shotmap: [
      { ...shot, id: 11, situation: 'Penalty', eventType: 'Goal', isBlocked: false },
      { ...shot, id: 12, situation: 'RegularPlay', eventType: 'AttemptSaved', isBlocked: true },
      { ...shot, id: 13, situation: 'Penalty', eventType: 'Goal', isBlocked: false, period: 'PenaltyShootout' },
    ],
  };
  const side = { id: home.id, starters: [{ id, name, positionId: 83 }, ...Array(10).fill({})], subs: [] };
  const events = [
    { eventId: 1, type: 'Goal', playerId: 12, isHome: true, newScore: [1, 0] },
    { eventId: 2, type: 'Card', playerId: id, isHome: true, card: 'Yellow' },
    { eventId: 3, type: 'Goal', playerId: id, isHome: true, newScore: [2, 0] },
    { eventId: 4, type: 'Goal', playerId: 34, isHome: false, newScore: [2, 1] },
    { eventId: 5, type: 'Goal', playerId: id, isHome: true, isPenaltyShootoutEvent: true },
  ];
  const report = {
    general: { finished: true, matchId: '5868237', matchTimeUTCDate: fixture.kickoff, matchRound: '23',
      leagueName: 'LaLiga', gender: 'male', homeTeam: home, awayTeam: away },
    header: { status: { ...status } },
    content: { lineup: { matchId: 5868237, homeTeam: side }, playerStats: { [id]: player }, matchFacts: { events: { events } } },
  };
  const request = async (target, options) => {
    assert.equal(options.redirect, 'error');
    assert.ok(options.signal instanceof AbortSignal);
    if (target === 'https://www.fotmob.com/teams/8634/fixtures/barcelona') {
      return new Response(html({ fallback: { 'team-8634': { fixtures: { allFixtures: { fixtures: games } } } } }));
    }
    assert.equal(target, url);
    return new Response(html(report));
  };
  return { games, report, player, side, stats, events, request };
}

test('uses standard assists, team goals and on-target totals without fantasy, blocks or shootout credits', async () => {
  const { report, request } = replay();
  const result = await fotmobStats(fixture, request);
  assert.equal(result.report, html(report));
  assert.equal(result.fotmobId, '5868237');
  const { stats } = result;
  assert.equal(stats.round, 'Matchweek 23');
  assert.equal(stats.start, true);
  assert.equal(stats.position, 'RW');
  assert.equal(stats.minutes, 62);
  assert.equal(stats.goals, 1);
  assert.equal(stats.assistDefinition, 'opta');
  assert.equal(stats.assists, 0);
  assert.equal(stats.shots_total, 2);
  assert.equal(stats.shots_on_target, 1);
  assert.equal(stats.penalty_attempts, 1);
  assert.equal(stats.penalty_goals, 1);
  assert.equal(stats.passes_completed, 13);
  assert.equal(stats.passes_attempted, 18);
  assert.equal(stats.yellow_cards, 1);
  assert.equal(stats.red_cards, 0);
  assert.equal(stats.ball_recoveries, 2);
  assert.equal(stats.ball_recoveries_source_url, url);
  assert.equal(stats.expected_source_url, url);
  assert.equal(stats.fotmob_xg, 0.9);
  assert.equal(stats.fotmob_npxg, 0.11);
  assert.equal(stats.fotmob_xa, 0.03);
  for (const key of ['blocks', 'xg', 'xa', 'rating', 'take_ons_successful', 'touches']) assert.ok(!(key in stats));
});

test('keeps team-first scores for away matches and checks each goal against home-first events', async () => {
  const { games: [game], report, request, events } = replay();
  const { general, content, header } = report;
  [game.home, game.away] = [game.away, game.home];
  [general.homeTeam, general.awayTeam] = [game.home, game.away];
  content.lineup.awayTeam = content.lineup.homeTeam;
  delete content.lineup.homeTeam;
  header.status.scoreStr = game.status.scoreStr = '1 - 2';
  for (const event of events) {
    event.isHome = !event.isHome;
    event.newScore?.reverse();
  }
  await assert.rejects(fotmobStats(fixture, request), /conflicts/);
  const result = await fotmobStats({ ...fixture, location: 'Away' }, request);
  assert.equal(result.stats.goals, 1);
  assert.equal(result.stats.yellow_cards, 1);
});

test('uses only verified team URLs and declines unavailable or malformed reports', async () => {
  await assert.rejects(fotmobStats({ ...fixture, team: 'Barcelona/../anything' }, () => assert.fail()), /Invalid FotMob fixture/);
  await assert.rejects(fotmobStats(fixture, async () => new Response('', { status: 429 })), /HTTP 429/);
  await assert.rejects(fotmobStats(fixture, async () => new Response('<html></html>')), /unavailable/);
});

test('credits an actual goal assist and leaves unreported substitute position unset', async () => {
  const { request, stats, side, events } = replay();
  side.starters[0] = { id: 9 };
  side.subs.push({ id, name, performance: { substitutionEvents: [{ type: 'subIn' }] } });
  events[0].assistPlayerId = id;
  stats.Assists.stat.value = 1;
  const result = await fotmobStats(fixture, request);
  assert.equal(result.stats.assists, 1);
  assert.equal(result.stats.start, false);
  assert.ok(!('position' in result.stats));
});

test('rejects partial and conflicting evidence instead of producing an import row', async () => {
  for (const [change, error] of [
    [r => r.games.push(r.games[0]), /exactly one/],
    [r => { r.games[0].status.finished = false; }, /not final/],
    [r => { r.report.header.status.awarded = true; }, /status conflict/],
    [r => { r.report.general.matchTimeUTCDate = '2026-12-02T20:31:00Z'; }, /identity/],
    [r => { r.report.general.awayTeam.name = 'Villarreal'; }, /opponent/],
    [r => { r.report.header.status.scoreStr = '1 - 2'; }, /score/],
    [r => { r.player.teamId = 99; }, /player identity/],
    [r => { r.events[0].assistPlayerId = id; }, /assists/],
    [r => { r.stats.Assists.stat.value = 1; }, /assists/],
    [r => { r.events.splice(3, 1); }, /goal log/],
    [r => { r.stats.Target.stat.value = 2; }, /shot totals/],
    [r => { delete r.stats.Recoveries; }, /Recoveries/],
  ]) {
    const data = replay();
    change(data);
    await assert.rejects(fotmobStats(fixture, data.request), error);
  }
});
