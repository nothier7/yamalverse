import assert from 'node:assert/strict';
import test from 'node:test';
import { comparisonPlot, expectedHref, expectedImage, expectedReport } from './expectedReport.ts';
import type { ShootingRow } from './queries/getMatchLog';
import { siteLanguages, localizedPath } from './siteLanguages.ts';

function fixture(id: number, changes: Partial<ShootingRow> = {}): ShootingRow {
  return {
    id, date: '2024-10-03', team: 'Barcelona', opponent: 'Sevilla', competition: 'La Liga',
    season: '2024/25', type: 'Club', year: 2024, location: 'Home', result_score: '2–0',
    result_outcome: 'W', goals: 1, assists: 0, minutes: 90, yellow_cards: 0, red_cards: 0,
    rating: null, round: null, take_ons_successful: null, take_ons_attempted: null,
    shots_total: 2, shots_on_target: 1, penalty_goals: 0, penalty_attempts: 0,
    expected_source_url: 'https://www.fotmob.com/match/' + id + '?player=1467236',
    touches: null, xg: 0.5, npxg: 0.5, xa: null, ...changes,
  };
}

const report = (rows: ShootingRow[], query = '') => expectedReport(rows, new URLSearchParams(query));

test('goals, non-penalty goals and assists use separate same-game samples and preserve true zeroes', () => {
  const rows = [
    fixture(4, { fotmob_xg: 0, fotmob_npxg: 0, goals: 0 }),
    fixture(3, { fotmob_xa: 0.25, assists: 1, goals: null }),
    fixture(1, { fotmob_xg: 1.5, fotmob_npxg: 0.75, goals: 2, penalty_goals: 1 }),
    fixture(2, { fotmob_xg: 0.25, fotmob_npxg: 0.25, penalty_goals: null, fotmob_xa: 1, assists: null }),
    fixture(5, { fotmob_xg: 2, expected_source_url: null }),
  ];
  const goals = report(rows);
  assert.deepEqual(goals.points.map(p => [p.id, p.sum, p.count]), [[1, 1.5, 2], [2, 1.75, 3], [4, 1.75, 3]]);
  assert.deepEqual(goals.totals, { count: 3, sum: 1.75, difference: 1.25 });
  const open = report(rows, 'stat=npxg');
  assert.equal(open.points.length, 2);
  assert.deepEqual(open.totals, { count: 1, sum: 0.75, difference: 0.25 });
  assert.deepEqual(report(rows, 'stat=xa').totals, { count: 1, sum: 0.25, difference: 0.75 });
  assert.equal(report([fixture(6)], 'stat=xa').totals, null);
});

test('team, period and competition filters persist on localized shared pages and PNGs', () => {
  const query = 'team=club&period=season%3A2024%2F25&competition=La+Liga&stat=xa';
  const result = report([fixture(1, { fotmob_xa: 0 }), fixture(2, { season: '2025/26' }),
    fixture(3, { team: 'Spain', type: 'International', competition: 'UEFA Euro', season: null })], query + '&utm_medium=test');
  assert.equal(result.games, 1);
  assert.equal(result.series.length, 2);
  assert.equal(result.series.find(s => s.label === '2024/25')?.covered, 1);
  for (const lang of siteLanguages) {
    assert.equal(expectedHref(lang, result.filters), localizedPath('/shooting/xg-xa', lang) + '?' + query);
    assert.equal(expectedImage(lang, result.filters), '/shooting/xg-xa/chart?locale=' + lang + '&' + query);
  }
  assert.equal(expectedHref('en', report([], 'team=invalid&stat=bad').filters), '/shooting/xg-xa');
});

test('both curves use one zero baseline, scale and endpoint, including sparse samples', () => {
  const data = comparisonPlot([{ sum: 0, count: 0 }, { sum: 1.5, count: 1 }], 100, 200);
  assert.equal(data.sum, 'M0 200L50 200L100 50');
  assert.equal(data.count, 'M0 200L50 200L100 100');
  assert.equal(comparisonPlot([], 100, 200).count, 'M0 200');
  assert.equal(comparisonPlot([{ sum: 0, count: 0 }], 100, 200).sum, 'M0 200L100 200');
});
