import assert from 'node:assert/strict';
import test from 'node:test';
import {
  compareTeamPeriods, getComparisonPace, getTeamPeriods, summarizeCompetitions, summarizeTeamMatches,
  teamMatchesHref, type TeamStatsMatch,
} from './teamStats.ts';

function match(id: number, date: string, season: string, extra: Partial<TeamStatsMatch> = {}): TeamStatsMatch {
  return { id, date, season, year: Number(date.slice(0, 4)), competition: 'La Liga', goals: 0, assists: 0, minutes: 90, ...extra };
}

test('compares both seasons through the newest season’s last logged match date', () => {
  const [newer, older] = getTeamPeriods([
    match(1, '2025-11-15', '2025/26', { goals: 1 }),
    match(2, '2025-12-02', '2025/26', { goals: 1 }),
    match(3, '2025-12-03', '2025/26', { goals: 3 }),
    match(4, '2026-12-02', '2026/27', { goals: 2, assists: 1 }),
  ], 'Club');
  const comparison = compareTeamPeriods(newer, older, 'date');
  assert.ok(comparison?.kind === 'date');
  assert.deepEqual([comparison.firstCutoff, comparison.secondCutoff], ['2026-12-02', '2025-12-02']);
  assert.deepEqual(comparison.second.matches.map(({ id }) => id), [1, 2]);
  assert.equal(getComparisonPace(comparison).second.at(-1)?.value, 2);
  assert.deepEqual(compareTeamPeriods(older, newer, 'date')?.first.matches.map(({ id }) => id), [1, 2]);
});

test('clamps Feb 29 to Feb 28 in a non-leap comparison year', () => {
  const [newer, older] = getTeamPeriods([
    match(1, '2024-02-29', '2023/24'), match(2, '2023-02-28', '2022/23'), match(3, '2023-03-01', '2022/23'),
  ], 'International');
  const comparison = compareTeamPeriods(newer, older, 'date');
  assert.ok(comparison?.kind === 'date');
  assert.equal(comparison.secondCutoff, '2023-02-28');
  assert.deepEqual(comparison.second.matches.map(({ id }) => id), [2]);
});

test('matches the first appearances of each season when the schedules differ', () => {
  const [newer, older] = getTeamPeriods([
    match(3, '2026-11-24', '2026/27', { assists: 1 }),
    match(2, '2025-10-01', '2025/26', { goals: 5 }),
    match(1, '2025-08-01', '2025/26', { goals: 1 }),
  ], 'Club');
  const comparison = compareTeamPeriods(newer, older, 'appearances');
  assert.ok(comparison?.kind === 'appearances');
  assert.equal(comparison.count, 1);
  assert.deepEqual(comparison.second.matches.map(({ id }) => id), [1]);
  assert.deepEqual(getComparisonPace(comparison).second, [{ x: 0, value: 0 }, { x: 1, value: 1 }, { x: 1, value: 1 }]);
});

test('uses total minutes for G+A per 90 and preserves missing goals', () => {
  const first = match(1, '2026-08-01', '2026/27', { goals: 1, minutes: 30 });
  const second = match(2, '2026-08-08', '2026/27', { goals: 0, assists: 1, minutes: 60 });
  assert.deepEqual(summarizeTeamMatches([first, second]), {
    appearances: 2, goals: 1, assists: 1, minutes: 90, contributions: 2, per90: 2,
  });
  assert.equal(summarizeTeamMatches([first, { ...second, goals: null }]).per90, null);
  assert.equal(summarizeTeamMatches([]).per90, null);
});

test('includes World Cup stats and links to the archive with the database competition name', () => {
  const rows = [
    match(1, '2026-07-14', '2025/26', { competition: 'FIFA World Cup', goals: 0 }),
    match(2, '2026-07-19', '2026/27', { competition: 'FIFA World Cup', goals: 1 }),
    match(3, '2026-11-15', '2026/27', { competition: 'UEFA Nations League', goals: 0 }),
  ];
  assert.deepEqual(summarizeCompetitions(rows).map(({ competition, appearances, goals }) => [competition, appearances, goals]), [
    ['FIFA World Cup', 2, 1], ['UEFA Nations League', 1, 0],
  ]);
  assert.equal(teamMatchesHref('International', '2026', 'FIFA World Cup'), '/matches?team=international&year=2026&competition=FIFA+World+Cup');
  assert.equal(teamMatchesHref('Club', '2026/27', 'Champions Lg'), '/matches?team=club&season=2026%2F27&competition=Champions+Lg');
});
