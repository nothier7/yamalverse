import test from 'node:test';
import assert from 'node:assert/strict';
import { caption } from '../shooting/labels.ts';
import type { ShootingRow } from './queries/getMatchLog';
import { shootingReport, shootingSummary, shootingHref, shootingParams, chartHref, linePath, plot } from './shooting.ts';

function fixture(id: number, changes: Partial<ShootingRow> = {}): ShootingRow {
  return {
    id, date: '2024-10-03', team: 'Barcelona', opponent: 'Sevilla', competition: 'La Liga',
    season: '2024/25', type: 'Club', year: 2024, location: 'Home', result_score: '2–0',
    result_outcome: 'W', goals: 1, assists: 0, minutes: 90, yellow_cards: 0, red_cards: 0,
    rating: null, round: null, take_ons_successful: null, take_ons_attempted: null,
    shots_total: 2, shots_on_target: 1, penalty_goals: 0, penalty_attempts: 0,
    touches: null, xg: 0.5, npxg: 0.5, xa: null, ...changes,
  };
}
const report = (rows: ShootingRow[], params = '') => shootingReport(rows, new URLSearchParams(params));

test('conversion and accuracy use separate matched samples, weighted by shot counts', () => {
  const line = shootingSummary([
    fixture(1, { goals: 2, shots_on_target: 2, penalty_goals: 1 }),
    fixture(2, { goals: 0, shots_total: 8, shots_on_target: null }),
    fixture(3, { goals: null, shots_on_target: 0 }),
    fixture(4, { shots_total: null, penalty_goals: null }),
  ]);
  assert.deepEqual(line.conversion, { shots: 10, made: 2, games: 2, rate: 20 });
  assert.deepEqual(line.accuracy, { shots: 4, made: 2, games: 2, rate: 50 });
  assert.equal(line.penaltyGames, 2);
  assert.equal(line.nonPenalty, 1);
});

test('no shots, zero conversion, unavailable and inconsistent observations remain distinct', () => {
  const noShots = fixture(1, { shots_total: 0, shots_on_target: 0, goals: 0 });
  assert.equal(shootingSummary([noShots]).conversion.rate, null);
  assert.equal(shootingSummary([noShots]).conversion.games, 1);
  assert.equal(shootingSummary([fixture(2, { goals: 0 })]).conversion.rate, 0);
  const missing = shootingSummary([fixture(3, { shots_total: null, penalty_goals: null, xg: null })]);
  assert.equal(missing.conversion.games, 0);
  assert.equal(missing.nonPenalty, null);
  assert.equal(missing.expected, null);
  assert.equal(shootingSummary([fixture(4, { shots_on_target: 3 })]).accuracy.games, 0);
});

test('matches goals only to sourced FotMob xG, including zeroes, without using archive xG', () => {
  const source = { expected_source_url: 'https://www.fotmob.com/match/1234?player=1467236' };
  const line = shootingSummary([
    fixture(133, { ...source, fotmob_xg: 0, goals: 0, xg: 5 }),
    fixture(134, { ...source, fotmob_xg: 0.25, xg: null }),
    fixture(1, { ...source, fotmob_xg: 4, goals: null }),
    fixture(2, { ...source, fotmob_xa: 0.1, fotmob_xg: null }),
    fixture(3, { fotmob_xg: 0.7 }),
    fixture(4, { fotmob_xg: 0.5, expected_source_url: 'https://example.com/match/1234' }),
  ]);
  assert.deepEqual(line.expected, { xg: 0.25, games: 2, goals: 1, difference: 0.75 });
  assert.equal(shootingSummary([fixture(5, { xg: 1.5 })]).expected, null);
});

test('rolling windows count the last ten filtered appearances chronologically and break for missing data', () => {
  const rows = Array.from({ length: 12 }, (_, i) => fixture(i, { shots_on_target: i === 1 ? null : 1 }));
  const trend = report([fixture(50, { competition: 'Champions Lg' }), ...rows.reverse()], 'competition=La+Liga&stat=accuracy').trend;
  assert.deepEqual(trend.map(p => [p.id, p.rate]), [[9, null], [10, null], [11, 50]]);
  assert.equal(report(rows.slice(0, 9)).trend.length, 0);
  assert.equal(report(rows).trend[0].rate, 50);
  const path = linePath(plot([trend[2], trend[1], trend[2]]), 100, 120);
  assert.equal(path.match(/M/g)?.length, 2);
  assert.ok(!path.includes('NaN'));
  assert.equal(plot([trend[2]]).coordinates[0].x, 0.5);
});

test('season and country filters persist in links and canonical previews but unknown inputs do not', () => {
  const rows = [fixture(3), fixture(2, { type: 'International', team: 'Spain', competition: 'UEFA Euro' })];
  const { filters, series, summary } = report(rows, 'team=club&period=season:2024/25&competition=La+Liga&stat=accuracy&utm_source=x');
  const query = 'team=club&period=season%3A2024%2F25&competition=La+Liga&stat=accuracy';
  assert.equal(shootingHref('es', filters), '/es/remates?' + query);
  assert.equal(chartHref('en', filters), '/shooting/chart?locale=en&' + query);
  assert.deepEqual(report(rows, shootingParams(filters).toString()).filters, filters);
  assert.equal(series.length, 1);
  assert.equal(summary.games, 1);
  assert.equal(report(rows, 'period=year:2024').filters.scope, 'International');
  assert.equal(shootingHref('en', report(rows, 'stat=x&competition=invalid&period=no').filters), '/shooting');
});

test('clinical matches prefer conversion, then more goals, with no scoreless matches', () => {
  const game = report([fixture(3, { goals: 0 }), fixture(4, { goals: 2, shots_total: 4 }),
    fixture(5, { goals: 1, shots_total: 1 }), fixture(9), fixture(7, { goals: 2, shots_total: 2 })]);
  assert.deepEqual(game.best.map(x => x.row.id), [7, 5, 4, 9]);
});

test('localized shooting pages and previews keep the same filtered shots and translated caption', () => {
  const query = 'team=club&period=season%3A2024%2F25&competition=Champions+Lg&stat=accuracy';
  const sample = report([fixture(1, { competition: 'Champions Lg', shots_total: 3 })], query);
  for (const [locale, path, competition, shots] of [
    ['fr', '/fr/tirs', 'Ligue des champions', 'Tirs'],
    ['pt', '/pt/finalizacoes', 'Liga dos Campeões', 'Finalizações'],
    ['ca', '/ca/xuts', 'Lliga de Campions', 'Xuts'],
  ] as const) {
    assert.equal(shootingHref(locale, sample.filters), path + '?' + query);
    assert.equal(chartHref(locale, sample.filters), '/shooting/chart?locale=' + locale + '&' + query);
    const summary = caption(sample, locale);
    assert.ok(summary.includes(competition));
    assert.ok(summary.includes('33,3%'));
    assert.ok(summary.endsWith(shots + ': 3'));
  }
});
