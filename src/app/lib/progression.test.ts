import assert from 'node:assert/strict';
import test from 'node:test';
import { buildProgression, competitionLabel, getMilestones, getProgressionOptions, readProgressionFilters, selectProgressionMatches, type ProgressionMatch } from './progression.ts';

function match(id: number, goals: number, assists: number, overrides: Partial<ProgressionMatch> = {}): ProgressionMatch {
  return {
    id, date: `2026-09-${String(id).padStart(2, '0')}`, season: '2026/27', year: 2026,
    team: 'Barcelona', opponent: 'Getafe', competition: 'La Liga',
    result_score: '2-0', minutes: 90, rating: 7.8, goals, assists, take_ons_successful: 0,
    ...overrides,
  };
}

test('keeps match output separate from running totals and averages only complete five-game windows', () => {
  const rows = [match(6, 3, 0), match(1, 0, 0), match(2, 1, 0), match(5, 0, 1), match(3, 0, 2), match(4, 0, 0)];
  const series = buildProgression(rows, 'ga');
  assert.deepEqual(series.points.map(({ match: row, value, total, average }) => [row.id, value, total, average]), [
    [1, 0, 0, null], [2, 1, 1, null], [3, 2, 3, null], [4, 0, 3, null], [5, 1, 4, 0.8], [6, 3, 7, 1.4],
  ]);
  assert.equal(series.total, 7);
});

test('shows unknown dribbles as a gap without treating a recorded zero as missing', () => {
  const rows = [
    match(1, 0, 0, { take_ons_successful: 4 }),
    match(2, 0, 0, { take_ons_successful: null }),
    match(3, 1, 0), match(4, 1, 1), match(5, 0, 0), match(6, 0, 0),
    match(7, 0, 0, { take_ons_successful: 5 }),
  ];
  const series = buildProgression(rows, 'dribbles');
  assert.deepEqual(series.points.slice(0, 3).map(({ value, total }) => [value, total]), [[4, 4], [null, null], [0, 4]]);
  assert.equal(series.points[5].average, null);
  assert.equal(series.points[6].average, 1);
  assert.equal(series.coverage, 6);
});

test('defaults Form to the latest season and reads old multi-competition links', () => {
  const rows = [match(1, 0, 0, { season: '2025/26' }), match(2, 1, 0), match(3, 0, 1, { competition: 'Champions Lg' })];
  const options = getProgressionOptions(rows);
  assert.deepEqual(readProgressionFilters(new URLSearchParams(), options), {
    view: 'form', metric: 'ga', period: { kind: 'season', value: '2026/27' }, competitions: [],
  });
  const career = readProgressionFilters(new URLSearchParams('view=career&metric=goals'), options);
  assert.deepEqual(career.period, { kind: 'all' });
  const linked = readProgressionFilters(new URLSearchParams('season=2026%2F27&metric=assists&comp=La+Liga&comp=Champions+Lg'), options);
  assert.deepEqual(selectProgressionMatches(rows, linked).map(({ id }) => id), [2, 3]);
});

test('combines old friendly filters without dropping other selected competitions', () => {
  const rows = [
    match(1, 0, 0, { team: 'Spain', competition: 'Friendlies (M)' }),
    match(2, 1, 0),
    match(3, 0, 1, { team: 'Spain', competition: 'FIFA World Cup' }),
  ];
  const options = getProgressionOptions(rows);
  const legacy = readProgressionFilters(new URLSearchParams('comp=Friendly&comp=La+Liga'), options);
  assert.deepEqual(selectProgressionMatches(rows, legacy).map(({ id }) => id), [1, 2]);
  const both = readProgressionFilters(new URLSearchParams('comp=Friendly&comp=Friendlies+(M)'), options);
  assert.deepEqual(both.competitions, ['Friendlies (M)']);
  assert.equal(competitionLabel('Friendly'), 'Friendlies');
});

test('pins a career milestone to the match that crossed it', () => {
  const goals = [match(1, 9, 0), match(2, 3, 0), match(3, 12, 0), match(4, 2, 0)];
  const { points } = buildProgression(goals, 'goals');
  assert.deepEqual(getMilestones(points, 'goals').map(({ index, value }) => [index, value]), [[1, 10], [3, 25]]);
});
