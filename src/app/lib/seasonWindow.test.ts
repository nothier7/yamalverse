import assert from 'node:assert/strict';
import test from 'node:test';
import { compareTeamPeriods, getComparisonPace, getTeamPeriods, type TeamStatsMatch } from './teamStats.ts';
import { chartMetric, comparisonLink, paceScale, seasonWindow } from './seasonWindow.ts';

test('leap day only appears on the chart once the aligned cutoff includes it', () => {
  const [year] = getTeamPeriods([game(7, '2025-02-20', 0), game(8, '2025-04-01', 1)], 'International');
  const full = compareTeamPeriods(year, latest, 'date');
  assert.ok(full);
  const feb = seasonWindow(full, 'goals', '2025-02-28');
  assert.equal(feb.second.appearances, 0);
  assert.equal(feb.pace.second[1].x, Date.parse('2025-03-01'));
  assert.equal(seasonWindow(full, 'goals', '2025-03-01').second.appearances, 1);
});

function game(id: number, date: string, goals: number | null, assists: number | null = 1): TeamStatsMatch {
  return { id, date, year: Number(date.slice(0, 4)), competition: 'La Liga', minutes: id * 10, goals, assists, season: null };
}

const [latest, prior] = getTeamPeriods([
  game(1, '2023-02-28', 0), game(2, '2023-03-01', 4), game(3, '2023-07-18', 1),
  game(4, '2024-02-29', 1), game(5, '2024-06-01', 1, 0), game(6, '2024-12-03', 0),
], 'International');

test('day cutoffs keep leap year alignment when reversed and do not include future games', () => {
  for (const order of [[prior, latest], [latest, prior]]) {
    const full = compareTeamPeriods(order[0], order[1], 'date');
    assert.ok(full);
    const model = seasonWindow(full, 'goals', '2024-02-29');
    const left = order[0] === prior;
    assert.equal(model.label, 'Through 29 Feb');
    assert.deepEqual([model.first.appearances, model.second.appearances], [1, 1]);
    assert.equal(model.first.goals, left ? 0 : 1);
    assert.equal(model.second.goals, left ? 1 : 0);
    assert.equal(getComparisonPace(model.comparison, 'goals').end, model.x);
    assert.equal(model.pace.end, Date.parse('2024-12-03'));
    const earlier = seasonWindow(full, 'minutes', '2024-02-28');
    const empty = left ? 'second' : 'first';
    assert.equal(earlier[empty].appearances, 0);
    assert.deepEqual(getComparisonPace(earlier.comparison, 'minutes')[empty], []);
  }
});

test('equal appearances, totals and round-trip share filters use exactly the selected matches', () => {
  const full = compareTeamPeriods(latest, prior, 'appearances');
  assert.ok(full);
  const model = seasonWindow(full, 'minutes', '2');
  assert.equal(model.first.minutes, 90);
  assert.equal(model.second.minutes, 30);
  const share = comparisonLink('International', model);
  assert.equal(share.path, '/international');
  assert.deepEqual(Object.fromEntries(share.params), {
    view: 'compare', year: '2024', against: '2023', align: 'appearances', metric: 'minutes', through: '2',
  });
  for (const input of ['1.5', '2.0', '1e0', '0', '-1', '4', null]) {
    assert.equal(seasonWindow(full, 'minutes', input).x, 3);
  }
  assert.equal(chartMetric('constructor'), 'contributions');
});

test('a missing assist suppresses the combined line only, and ticks cover the data', () => {
  const [patchy] = getTeamPeriods([game(7, '2025-02-28', 2, null)], 'International');
  const full = compareTeamPeriods(patchy, prior, 'appearances');
  assert.ok(full);
  assert.deepEqual(getComparisonPace(full).first, []);
  assert.equal(getComparisonPace(full, 'goals').first.at(-1)?.value, 2);
  for (const metric of ['minutes', 'goals', 'assists', 'contributions'] as const) {
    const pace = getComparisonPace(full, metric);
    const scale = paceScale(pace);
    assert.ok(scale.limit > 0 && scale.ticks.length <= 5);
    assert.ok([...pace.first, ...pace.second].every(point => point.value <= scale.limit));
  }
});
