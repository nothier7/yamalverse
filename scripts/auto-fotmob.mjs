import assert from 'node:assert/strict';
import { extractRecoveries } from './fotmob-recoveries.mjs';

const origin = 'https://www.fotmob.com';
const playerId = 1467236;
const teams = new Map([['Barcelona', 8634], ['Spain', 6720]]);
const knockout = new Map([['1/16', 'Round of 32'], ['1/8', 'Round of 16'],
  ['1/4', 'Quarter-finals'], ['1/2', 'Semi-finals'], ['final', 'Final']]);

async function page(path, request) {
  const response = await request(origin + path, { redirect: 'error', signal: AbortSignal.timeout(16000) });
  if (!response.ok) throw Error('FotMob unavailable: HTTP ' + response.status);
  const report = await response.text();
  const embedded = report.match(/<script id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s)?.[1];
  assert.ok(embedded, 'FotMob report unavailable');
  let raw;
  try { raw = JSON.parse(embedded).props.pageProps; }
  catch { throw Error('Invalid FotMob report'); }
  return { report, raw };
}

function stage(competition, { matchRound, leagueName }) {
  if (competition === 'La Liga' && /^(?:[1-9]|[12]\d|3[0-8])$/.test(matchRound)) return 'Matchweek ' + matchRound;
  if (competition === 'Champions Lg' && /^Champions League Grp\. /.test(leagueName)) return 'Group stage';
  if (competition === 'Champions Lg' && leagueName === 'Champions League' && /^[1-8]$/.test(matchRound)) return 'League Phase';
  if (competition === 'UEFA Nations League' && /^UEFA Nations League A Grp\. /.test(leagueName)) return 'League A';
  if (competition === 'FIFA World Cup' && /^World Cup Grp\. /.test(leagueName)) return 'Group Stage';
  if (competition === 'UEFA Euro' && /^EURO Grp\. /.test(leagueName)) return 'Group stage';
  if (competition === 'Friendlies (M)' || competition === 'Friendly') return competition;
  const round = knockout.get(matchRound);
  if (competition === 'FIFA World Cup' && round) return round.replace('-finals', 'finals');
  if (['Copa del Rey', 'Champions Lg', 'Supercopa de Espana', 'UEFA Euro', 'UEFA Nations League'].includes(competition)) return round;
}

// Cross-check the ordinary Opta assist total against the final scoring log.
// A penalty won, fantasy assist, own goal or shootout never creates an assist.
function incidents(events, home, fixture) {
  assert.ok(Array.isArray(events), 'Missing FotMob event log');
  let goals = 0, assists = 0, yellow = 0, red = 0;
  const score = [0, 0];
  const ids = new Set();
  for (const event of events) {
    if (!['Goal', 'Card'].includes(event.type) || event.isPenaltyShootoutEvent) continue;
    assert.ok(Number.isSafeInteger(event.eventId) && event.eventId > 0 && !ids.has(event.eventId)
      && typeof event.isHome === 'boolean', 'Ambiguous FotMob event');
    ids.add(event.eventId);
    if (event.type === 'Card') {
      if (event.playerId !== playerId) continue;
      assert.ok(event.isHome === home && ['Yellow', 'Red', 'YellowRed'].includes(event.card), 'Unrecognized FotMob card');
      if (event.card !== 'Red') yellow++;
      if (event.card !== 'Yellow') red++;
      continue;
    }
    score[event.isHome ? 0 : 1]++;
    assert.deepEqual(event.newScore, score, 'FotMob goal sequence mismatch');
    if (event.ownGoal || (event.playerId !== playerId && event.assistPlayerId !== playerId)) continue;
    assert.ok(event.isHome === home && event.playerId !== event.assistPlayerId, 'FotMob scorer or assist mismatch');
    if (event.playerId === playerId) goals++;
    else assists++;
  }
  assert.deepEqual(home ? score : score.reverse(), [fixture.teamGoals, fixture.opponentGoals], 'Incomplete FotMob goal log');
  return { goals, assists, yellow_cards: yellow, red_cards: red };
}

function playerStats(player, actions, recoveries) {
  const fields = player.stats.flatMap(group => Object.values(group.stats));
  function read(key, type = 'integer') {
    const matches = fields.filter(f => f.key === key);
    if (!matches.length) return null;
    const { stat } = matches[0];
    assert.ok(matches.length === 1 && stat?.type === type && Number.isFinite(stat.value) && stat.value >= 0 &&
      (type === 'double' || Number.isSafeInteger(stat.value)), 'Invalid FotMob ' + key);
    return stat;
  }
  const integer = key => read(key)?.value;
  function fraction(key, successful, attempted) {
    const metric = read(key, 'fractionWithPercentage');
    if (!metric) return {};
    assert.ok(Number.isSafeInteger(metric.total) && metric.total >= metric.value, 'Invalid FotMob ' + key + ' total');
    return { [successful]: metric.value, [attempted]: metric.total };
  }
  assert.ok(integer('goals') === actions.goals && integer('assists') === actions.assists,
    'FotMob standard goals or assists disagree with goal events');
  const minutes = integer('minutes_played');
  assert.ok(minutes > 0 && minutes <= 120, 'Unknown FotMob minutes');
  assert.ok(Array.isArray(player.shotmap), 'Missing FotMob shot map');
  const shots = player.shotmap.filter(s => s.period !== 'PenaltyShootout');
  assert.ok(shots.every(s => Number.isSafeInteger(s.id) && s.id > 0 && s.playerId === playerId && s.teamId === player.teamId &&
    s.period && s.situation && typeof s.isOnTarget === 'boolean' && typeof s.isBlocked === 'boolean') &&
    new Set(shots.map(s => s.id)).size === shots.length, 'Invalid FotMob shot map');
  // Shot-map trajectories aimed at goal can still have been blocked.
  const onTarget = shots.filter(s => s.isOnTarget && !s.isBlocked).length;
  assert.ok((integer('total_shots') ?? 0) === shots.length && (integer('ShotsOnTarget') ?? 0) === onTarget &&
    shots.filter(s => s.eventType === 'Goal').length === actions.goals, 'FotMob shot totals disagree');
  const penalties = shots.filter(s => s.situation === 'Penalty');
  const xg = read('expected_goals', 'double')?.value ?? null;
  const npxg = read('expected_goals_non_penalty', 'double')?.value ?? null;
  const xa = read('expected_assists', 'double')?.value ?? null;
  assert.ok(npxg === null || (xg !== null && npxg <= xg), 'Invalid FotMob non-penalty xG');
  const stats = {
    ...actions, assistDefinition: 'opta', minutes,
    shots_total: shots.length, shots_on_target: onTarget,
    penalty_attempts: penalties.length, penalty_goals: penalties.filter(s => s.eventType === 'Goal').length,
    ...fraction('accurate_passes', 'passes_completed', 'passes_attempted'),
    ...fraction('dribbles_succeeded', 'take_ons_successful', 'take_ons_attempted'),
    ball_recoveries: recoveries.ball_recoveries, ball_recoveries_source_url: recoveries.url,
    ...(xg === null && xa === null ? {} :
      { fotmob_xg: xg, fotmob_npxg: npxg, fotmob_xa: xa, expected_source_url: recoveries.url }),
  };
  for (const [field, key] of [['touches', 'touches'], ['tackles', 'matchstats.headers.tackles'], ['interceptions', 'interceptions']]) {
    const count = integer(key);
    if (count !== undefined) stats[field] = count;
  }
  return stats;
}

function finished(status) {
  return status?.finished === true && !status.cancelled && !status.awarded;
}

export async function fotmobStats(fixture, request = fetch) {
  const team = teams.get(fixture.team);
  const time = Date.parse(fixture.kickoff);
  assert.ok(team && typeof fixture.kickoff === 'string' && /T\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d)$/.test(fixture.kickoff) &&
    Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === fixture.date &&
    [fixture.teamGoals, fixture.opponentGoals].every(n => Number.isSafeInteger(n) && n >= 0) &&
    ['Home', 'Away', 'Neutral'].includes(fixture.location), 'Invalid FotMob fixture');
  const { raw: schedule } = await page('/teams/' + team + '/fixtures/' + fixture.team.toLowerCase(), request);
  const fixtures = schedule.fallback?.['team-' + team]?.fixtures?.allFixtures?.fixtures;
  const matches = fixtures?.filter(f => Date.parse(f.status?.utcTime) === time && [f.home?.id, f.away?.id].includes(team));
  assert.equal(matches?.length, 1, 'Expected exactly one FotMob fixture at kickoff');
  const [game] = matches;
  const home = game.home.id === team;
  assert.ok(Number.isSafeInteger(game.id) && game.id > 0 && finished(game.status) &&
    (fixture.location === 'Neutral' || fixture.location === (home ? 'Home' : 'Away')) &&
    game.home.score === (home ? fixture.teamGoals : fixture.opponentGoals) &&
    game.away.score === (home ? fixture.opponentGoals : fixture.teamGoals), 'FotMob fixture is not final or conflicts');

  const fotmobId = String(game.id);
  const { report, raw } = await page('/match/' + fotmobId + '?player=' + playerId, request);
  const { general, header, content } = raw;
  assert.ok(finished(header?.status) && !raw.ongoing && !raw.hasPendingVAR && general?.gender === 'male' &&
    Date.parse(general.matchTimeUTCDate) === time && general.homeTeam.id === game.home.id &&
    general.awayTeam.id === game.away.id, 'FotMob match identity or status conflict');
  // Use the provider fixture key only for verification; no archive ID exists yet.
  const recoveries = extractRecoveries(fotmobId, {
    ...fixture, id: game.id, score: fixture.teamGoals + '-' + fixture.opponentGoals,
  }, report);
  const player = content.playerStats[playerId];
  const lineup = content.lineup;
  const side = home ? lineup?.homeTeam : lineup?.awayTeam;
  assert.ok(player.optaId === '593109' && lineup?.matchId === game.id && side?.id === team &&
    side.starters?.length === 11 && Array.isArray(side.subs), 'Incomplete FotMob lineup');
  const appearances = [...side.starters, ...side.subs].filter(p => p.id === playerId);
  const [entry] = appearances;
  const start = side.starters.includes(entry);
  assert.ok(appearances.length === 1 && entry.name === player.name &&
    (start || entry.performance?.substitutionEvents?.some(s => s.type === 'subIn')), 'Unconfirmed FotMob appearance');
  const actions = incidents(content.matchFacts?.events?.events, home, fixture);
  const stats = { ...playerStats(player, actions, recoveries), start };
  if (entry.positionId === 83 && player.positionId === 83) stats.position = 'RW';
  const round = stage(fixture.competition, general);
  if (round) stats.round = round;
  return { report, fotmobId, stats };
}
