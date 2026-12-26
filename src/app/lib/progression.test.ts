import assert from 'node:assert/strict';
import test from 'node:test';
import { progressionLayout, progressionQuery } from './progressionGraphic.ts';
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

test('copying a progression chart locks the default season, competition selection and selected match', () => {
  const rows = [match(1, 1, 0), match(2, 0, 1, { competition: 'Champions Lg' })];
  const filters = readProgressionFilters(new URLSearchParams('metric=goals&comp=La+Liga&comp=Champions+Lg&utm_source=b'), getProgressionOptions(rows));
  const query = progressionQuery(filters, 2);
  assert.equal(query.get('match'), '2');
  assert.equal(query.has('utm_source'), false);
  assert.deepEqual(readProgressionFilters(query, getProgressionOptions([...rows, match(3, 1, 0, { season: '2027/28' })])), filters);
  const all = readProgressionFilters(new URLSearchParams('period=all&metric=assists'), getProgressionOptions(rows));
  assert.equal(progressionQuery(all, 1).get('period'), 'all');
});

test('the plot breaks at gaps and only connects consecutive fully covered five-match windows', () => {
  const rows = Array.from({ length: 12 }, (_, i) => match(i + 1, 1, 0, { take_ons_successful: i === 5 ? null : i }));
  const { points } = buildProgression(rows, 'dribbles');
  const career = progressionLayout(points, 'career', 680, 310);
  const form = progressionLayout(points, 'form', 252, 220);
  assert.deepEqual(career.segments.map(({ start, end }) => [start, end]), [[0, 4], [6, 11]]);
  assert.deepEqual(form.segments.map(({ start, end }) => [start, end]), [[4, 4], [10, 11]]);
  assert.equal(form.y(0), form.bottom);
  assert.equal(form.values[0], 0);
  assert.equal(form.values[5], null);
  assert.equal(career.values.at(-1), 61);
  assert.deepEqual(form.labels, [0, 11]);
  const one = progressionLayout(points.slice(0, 1), 'career', 252, 220);
  assert.deepEqual(one.labels, [0]);
  assert.equal(one.x(0), (one.left + one.right) / 2);
  assert.equal(one.y(0), one.bottom);
});
