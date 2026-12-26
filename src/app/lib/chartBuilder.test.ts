import assert from 'node:assert/strict';
import test from 'node:test';
import { buildChart, chartArchive, chartQuery, readChart } from './chartBuilder.ts';

const base = {
  id: 4, date: '2025-06-14', type: 'Club', year: 2025, season: '2024/25',
  minutes: 84, goals: 1, assists: 0, take_ons_successful: 2, take_ons_attempted: 4,
} as const;
const rows = chartArchive([
  { ...base, id: 2, date: '2025-09-01', season: '2025/26', goals: 0, assists: 2 },
  { ...base, id: 3, type: 'International', date: '2025-07-08', goals: null, assists: 1 },
  base,
]);

test('sharing preserves selections after new appearances without trusting supplied stats', () => {
  const initial = readChart({
    metric: 'ga', compare: 'assists', team: 'club', style: 'bar', view: 'form',
    period: 'last10', total: '999', goals: '99',
  }, rows);
  const params = chartQuery(initial);
  assert.equal(params.toString(), 'metric=ga&compare=assists&team=club&period=last10&style=bar&view=form&through=2');
  const later = [...rows, { ...rows[2], id: 100, date: '2026-01-01', goals: 3 }];
  const restored = readChart(Object.fromEntries(params), later);
  assert.deepEqual(restored, initial);
  const chart = buildChart(later, restored);
  assert.deepEqual(chart.series.map(s => s.values), [[1, 2], [0, 2]]);
  assert.deepEqual(chart.series.map(s => s.total), [3, 2]);
});

test('missing data creates a gap, not a zero or an unearned contribution', () => {
  const chart = buildChart(rows, readChart({ metric: 'ga', compare: 'goals' }, rows));
  assert.deepEqual(chart.series.map(s => s.values), [[1, null, 3], [1, null, 1]]);
  assert.equal(chart.series[0].coverage, 2);
  assert.equal(chart.partial, true);
  const missing = buildChart(rows, readChart({ metric: 'ga', team: 'international' }, rows));
  assert.equal(missing.series[0].total, null);
  assert.equal(missing.hasData, false);
  const zero = buildChart(rows, readChart({ metric: 'goals', period: '2025/26' }, rows));
  assert.equal(zero.series[0].total, 0);
  assert.equal(zero.hasData, true);
});

test('dribble pairs require both counts and successful cannot exceed attempted', () => {
  const games = chartArchive([base, { ...base, id: 5, take_ons_attempted: 1 },
    { ...base, id: 6, take_ons_successful: null }, { ...base, id: 7, take_ons_attempted: null }]);
  const chart = buildChart(games, readChart({ metric: 'attempts', compare: 'dribbles' }, games));
  assert.deepEqual(chart.series.map(s => s.values), [[4, null, null, null], [2, null, null, null]]);
});

test('only valid selections survive URL parsing; calendar years, seasons and empty data are distinct', () => {
  const selected = readChart({
    metric: ['assists', 'goals'], compare: 'goals', period: '2050/51',
    style: 'constructor', view: 'none', team: 'other', through: '1000',
  }, rows);
  assert.deepEqual(selected, {
    metric: 'goals', compare: 'none', team: 'all', period: 'last20', style: 'line', view: 'total', through: '2',
  });
  assert.equal(buildChart(rows, readChart({ period: '2025' }, rows)).matches.length, 3);
  assert.equal(buildChart(rows, readChart({ period: '2024/25' }, rows)).matches.length, 2);
  assert.equal(buildChart(rows, readChart({ team: 'international', period: '2025/26' }, rows)).hasData, false);
  assert.equal(buildChart([], readChart({}, [])).hasData, false);
});

test('last 10 refers to the chosen team, not the last 10 combined appearances', () => {
  const games = chartArchive(Array.from({ length: 30 }, (_, i) => ({
    ...base, id: i + 1, type: i % 2 ? 'Club' : 'International',
  })));
  const chart = buildChart(games, readChart({ team: 'club', period: 'last10' }, games));
  assert.equal(chart.matches.length, 10);
  assert.equal(chart.matches[0].id, 12);
  assert.equal(chart.series[0].total, 10);
});
