import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { extractRecoveries } from './fotmob-recoveries.mjs';

export function extractExpected(matchId, fixture, report, timeZone = 'UTC') {
  const raw = report.match(/<script id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s)?.[1] ?? report;
  const { id, date, team, opponent, competition, score, url } = extractRecoveries(matchId, fixture, raw, timeZone);
  const data = JSON.parse(raw);
  const player = (data.props?.pageProps ?? data).content.playerStats[1467236];
  const fields = player.stats.flatMap(group => Object.values(group.stats));
  const read = (key, type = 'double') => {
    const matches = fields.filter(field => field.key === key);
    if (!matches.length) return null;
    const stat = matches[0].stat;
    assert.ok(matches.length === 1 && stat?.type === type && Number.isFinite(stat.value) && stat.value >= 0 &&
      (type !== 'integer' || Number.isSafeInteger(stat.value)), 'Check ' + key);
    return stat.value;
  };

  const shots = read('total_shots', 'integer');
  const events = player.shotmap;
  if (events != null) {
    assert.ok(Array.isArray(events) && events.every(event => event.situation && event.period), 'Check shotmap');
    const inPlay = events.filter(event => event.period !== 'PenaltyShootout');
    if (shots !== null) assert.equal(inPlay.length, shots, 'Check shot count');
  }
  const penalties = events?.filter(event => event.situation === 'Penalty')
    .map(({ min, period, expectedGoals }) => ({ minute: min, period, expectedGoals }));
  const fotmob = {
    shots_total: shots, assists: read('assists', 'integer'), goals: read('goals', 'integer'),
    penalty_attempts: penalties?.filter(event => event.period !== 'PenaltyShootout').length ?? null,
    xg: read('expected_goals'), npxg: read('expected_goals_non_penalty'), xa: read('expected_assists'),
  };
  if (fotmob.xg !== null && fotmob.npxg !== null) assert.ok(fotmob.npxg <= fotmob.xg, 'Check non-penalty xG');
  return { id, date, team, opponent, competition, score, url, fotmob,
    ...(penalties?.length ? { penalty_events: penalties } : {}) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const [matchId, fixture, timeZone, ...extra] = process.argv.slice(2);
    assert.ok(matchId && fixture && !extra.length,
      'Usage: node scripts/fotmob-expected.mjs FOTMOB_ID FIXTURE_JSON [VENUE_TIMEZONE] < report.html');
    console.log(JSON.stringify(extractExpected(matchId, JSON.parse(fixture), readFileSync(0, 'utf8'), timeZone), null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
