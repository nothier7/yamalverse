import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { setTimeout as wait } from 'node:timers/promises';
import { observe, targets } from './collect-recipient-big-chances.mjs';
import ledger from './backfills/recipient-big-chances.json' with { type: 'json' };
import archive from './backfills/fotmob-shot-events.json' with { type: 'json' };

const fixtures = new Map(archive.reports.map(r => [r.id, r]));
const integer = n => Number.isSafeInteger(n) && n >= 0;
const shotPeriod = key => key.replace('ExtraHalf', 'HalfExtra');

export function reconcile(row, { periods, goals, missed }) {
  const fixture = fixtures.get(row.id);
  assert.equal(row.url, fixture.url);
  assert.equal(new Set(missed.map(([id]) => id)).size, missed.length);
  assert.ok(missed.every(([id, n]) => integer(id) && integer(n)));
  assert.equal(missed.reduce((n, [, v]) => n + v, 0), row.teamMissed);
  for (const player of row.players) {
    assert.equal(missed.find(([id]) => id === player.playerId)?.[1] ?? null, player.missed);
  }
  assert.equal(new Set(goals.map(([id]) => id)).size, goals.length);
  const byPeriod = new Map(periods.map(([key, big, misses]) => {
    assert.ok(integer(big) && integer(misses) && big >= misses);
    const period = shotPeriod(key);
    const scored = goals.filter(([, p]) => p === period).length;
    assert.ok(big - misses <= scored);
    return [period, { scored, bigGoals: big - misses, misses }];
  }));
  assert.equal(byPeriod.size, periods.length);
  assert.ok(goals.every(([id, p]) => integer(id) && byPeriod.has(p)));
  assert.equal(periods.reduce((n, [, v]) => n + v, 0), row.teamBig);
  assert.equal(periods.reduce((n, [, , v]) => n + v, 0), row.teamMissed);
  const scoreMatches = goals.length === Number(fixture.score.split('-')[0]);
  const shots = [];
  for (const { event, link, player, bigChance } of row.shots) {
    const shot = targets.get(row.id).find(s => s.id === event && s.link === link);
    assert.equal(shot.playerId, player);
    const half = byPeriod.get(shot.period);
    const goal = shot.eventType === 'Goal';
    assert.equal(goals.some(([id, p]) => id === event && p === shot.period), goal);
    let basis;
    if (goal) {
      if (half.bigGoals === 0) basis = 'no-period-goals';
      else if (scoreMatches && row.teamBig - row.teamMissed === goals.length) basis = 'all-team-goals';
      else if (scoreMatches && half.bigGoals === half.scored) basis = 'all-period-goals';
    } else if (!half.misses) {
      basis = 'no-period-misses';
    } else if (missed.filter(([id]) => id !== player).reduce((n, [, v]) => n + v, 0) === row.teamMissed) {
      basis = 'team-misses-exhausted';
    }
    if (!basis) continue;
    const value = basis.startsWith('all-');
    if (bigChance === null) shots.push({ event, link, bigChance: value, basis });
    else assert.equal(value, bigChance);
  }
  return shots.sort((a, b) => a.event - b.event);
}

export function readReport(row, html) {
  const { id, source, url, shots, ...stats } = row;
  assert.equal(source, 'FotMob');
  assert.ok(shots.length);
  assert.deepEqual(observe(fixtures.get(id), html), stats);
  const raw = html.match(/<script id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s)[1];
  const { general, content } = JSON.parse(raw).props.pageProps;
  const team = Number(content.playerStats[1467236].teamId);
  const side = general.homeTeam.name === fixtures.get(id).team ? 0 : 1;
  const goals = content.shotmap.shots.filter(s => Number(s.teamId) === team &&
    s.period !== 'PenaltyShootout' && !s.isOwnGoal && s.eventType === 'Goal').map(s => [s.id, s.period]);
  const missed = Object.values(content.playerStats).filter(p => Number(p.teamId) === team)
    .flatMap(p => p.stats.flatMap(g => Object.values(g.stats)).filter(s => s.key === 'big_chance_missed_title')
      .map(s => [Number(p.id), s.stat.value]));
  const periods = Object.entries(content.stats.Periods).filter(([key]) => key !== 'All')
    .map(([key, obj]) => [key, ...['big_chance', 'big_chance_missed_title'].map(name =>
      obj.stats.flatMap(g => g.stats).find(s => s.key === name)?.stats[side] ?? null)]);
  return { id, url, periods, goals, missed, shots: reconcile(row, { periods, goals, missed }) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const ids = new Set(process.argv.slice(2).map(Number));
  const rows = ledger.reports.filter(r => r.source === 'FotMob' && ids.has(r.id) && r.shots.length);
  assert.ok(ids.size && ids.size === rows.length, 'Provide reviewed fixture IDs');
  for (const row of rows) {
    assert.match(row.url, /^https:\/\/www\.fotmob\.com\/match\/\d+\?player=1467236$/);
    const response = await fetch(row.url, { signal: AbortSignal.timeout(15000) });
    assert.ok(response.ok, 'HTTP ' + response.status);
    console.log(JSON.stringify(readReport(row, await response.text())));
    await wait(850);
  }
}
