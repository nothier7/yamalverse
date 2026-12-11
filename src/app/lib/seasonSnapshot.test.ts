import assert from 'node:assert/strict';
import test from 'node:test';
import { buildSnapshots } from './seasonSnapshot.ts';
import type { TeamStatsMatch, TeamStatsScope } from './teamStats.ts';

function match(id: number, date: string, season: string, type: TeamStatsScope, stats: Partial<TeamStatsMatch> = {}) {
  return { id, date, season, type, year: Number(date.slice(0, 4)), competition: null, minutes: 90, goals: 0, assists: 0, ...stats };
}

test('shows full totals but compares only the earliest shared appearances for each team', () => {
  const periods = buildSnapshots([
    match(4, '2026-11-03', '2026/27', 'Club', { goals: 3 }),
    match(2, '2025-10-02', '2025/26', 'Club', { goals: 1 }),
    match(3, '2026-10-01', '2026/27', 'International', { assists: 1 }),
    match(1, '2026-10-01', '2026/27', 'Club', { assists: 1, goals: 1 }),
  ]);
  const latest = periods[0];
  assert.equal(latest.label, '2026/27');
  assert.equal(latest.teams.all.totals.appearances, 3);
  assert.equal(latest.teams.all.totals.contributions, 6);
  assert.deepEqual(latest.teams.all.comparison, { previousLabel: '2025/26', count: 1, currentGA: 2, previousGA: 1 });
  assert.equal(latest.teams.Club?.totals.contributions, 5);
  assert.equal(latest.teams.Club?.comparison?.currentGA, 2);
  assert.equal(latest.teams.International?.totals.assists, 1);
  assert.equal(latest.teams.International?.comparison, null);
  assert.equal(periods[1].teams.International, null);
});

test('compares calendar years across seasons and ignores gaps in coverage', () => {
  const periods = buildSnapshots([
    match(1, '2024-12-01', '2024/25', 'International', { goals: 2 }),
    match(2, '2025-02-01', '2024/25', 'Club', { goals: 1 }),
    match(3, '2026-02-01', '2025/26', 'International', { goals: 2 }),
    match(4, '2026-09-01', '2026/27', 'Club', { assists: 1 }),
  ]);
  const year = periods.find(({ label }) => label === '2026');
  assert.equal(year?.teams.all.totals.appearances, 2);
  assert.deepEqual(year?.teams.Club?.comparison, { previousLabel: '2025', count: 1, currentGA: 1, previousGA: 1 });
  assert.equal(year?.teams.International?.comparison, null);
});

test('does not replace a missing contribution, undefined rate, or empty log with zero', () => {
  const [latest, previous] = buildSnapshots([
    match(1, '2025-09-01', '2025/26', 'Club', { goals: null }),
    match(2, '2026-09-01', '2026/27', 'Club', { minutes: 0 }),
  ]);
  assert.equal(previous.teams.all.totals.contributions, null);
  assert.equal(latest.teams.all.totals.contributions, 0);
  assert.equal(latest.teams.all.totals.per90, null);
  assert.equal(latest.teams.all.comparison, null);
  assert.deepEqual(buildSnapshots([]), []);
});
