import test from 'node:test';
import assert from 'node:assert/strict';
import { chartSummary } from '../fouls-drawn/labels.ts';
import type { PerformanceRow } from './queries/getMatchLog';
import { pressureChart, pressureHref, pressureParams, pressureReport, pressureStats } from './pressure.ts';
import { plotLabels, pressurePlot } from './pressurePlot.ts';

function game(id: number, data: Partial<PerformanceRow> = {}): PerformanceRow {
  return {
    id, date: '2024-09-13', competition: 'La Liga', location: 'Away', team: 'Barcelona', opponent: 'Real Madrid',
    result_score: '0–0', result_outcome: 'D', goals: 0, assists: 0, minutes: 90, yellow_cards: 0, red_cards: 0,
    rating: null, type: 'Club', season: '2024/25', year: 2024, round: 'Matchweek 5',
    take_ons_successful: 3, take_ons_attempted: 4, key_passes: null, big_chances_created: null,
    duels_won: null, duels_attempted: null, fouls_drawn: 2, crosses_completed: null, crosses_attempted: null, ...data,
  };
}

const log = [
  game(1, { minutes: 45, season: '2023/24', duels_won: 3, duels_attempted: 4 }),
  game(2, { duels_won: 0, duels_attempted: 1, opponent: 'Real Madrid CF' }),
  game(3, { minutes: 90, fouls_drawn: null, duels_won: 3 }),
  game(4, { opponent: 'Betis', fouls_drawn: 0 }),
  game(5, { opponent: 'Real Betis', fouls_drawn: 0 }),
  game(6, { opponent: 'Betis', fouls_drawn: 0 }),
  game(7, { opponent: 'Bayern Munich', competition: 'Champions Lg', take_ons_successful: null }),
  game(8, { opponent: 'England', competition: 'UEFA Euro', type: 'International', team: 'Spain' }),
];

function report(query = '') {
  return pressureReport(log, new URLSearchParams(query));
}

test('uses paired minutes for both axes, independent complete duel pairs and weighted ratios', () => {
  const stats = pressureStats(log.slice(0, 3));
  assert.equal(stats.covered, 2);
  assert.equal(stats.minutes, 135);
  assert.equal(stats.dribbles90, 4);
  assert.equal(stats.fouls90, 4 * 90 / 135);
  assert.equal(stats.duelGames, 2);
  assert.equal(stats.winRate, 60);
  assert.equal(pressureStats([game(1, { fouls_drawn: null })]).dribbles, null);
  assert.equal(pressureStats([game(1, { take_ons_successful: null })]).fouls90, null);
  assert.equal(pressureStats([game(1, { minutes: 0 })]).dribbles90, null);
  assert.equal(pressureStats([game(1, { duels_won: 0, duels_attempted: 0 })]).winRate, null);
  assert.equal(pressureStats([game(1, { duels_won: 0, duels_attempted: 3 })]).winRate, 0);
});

test('La Liga groups aliases and only suppresses opponents below the threshold, not their games', () => {
  const league = report();
  assert.equal(league.totals.games, 6);
  assert.equal(league.filters.min, 270);
  assert.deepEqual(league.opponents.map(row => [row.name, row.y]), [['Betis', 0]]);
  const lower = report('min=90');
  assert.deepEqual(lower.totals, league.totals);
  assert.equal(lower.opponents[0].slug, 'real-madrid');
  assert.equal(lower.opponents[0].minutes, 135);
  assert.equal(report('min=180').opponents.length, 1);
  assert.equal(report('competition=all').totals.games, 7);
  assert.equal(report('competition=Champions+Lg').opponents.length, 0);
});

test('club seasons and Spain years stay separate, comparison history keeps other periods', () => {
  const club = report('period=season:2024/25');
  assert.equal(club.filters.min, 1);
  assert.equal(club.totals.games, 5);
  assert.deepEqual(club.series.map(p => [p.label, p.stats.games]), [['2024/25', 5], ['2023/24', 1]]);
  const spain = report('team=international&period=year:2024');
  assert.equal(spain.filters.period, 'year:2024');
  assert.equal(spain.filters.competition, 'all');
  assert.deepEqual(spain.opponents.map(row => row.name), ['England']);
  assert.equal(report('team=international&period=season:2024/25').filters.period, null);
});

test('shared pages and images only use canonical filters and eligible opponent names', () => {
  const { filters } = report('team=club&min=90&opponent=real-madrid&utm_source=statcard');
  assert.equal(pressureHref('es', filters), '/es/faltas-recibidas?min=90&opponent=real-madrid');
  assert.equal(pressureChart('en', filters), '/fouls-drawn/chart?locale=en&min=90&opponent=real-madrid');
  assert.deepEqual(pressureReport(log, pressureParams(filters)).filters, filters);
  assert.equal(pressureHref('en', report('min=999&competition=bogus&opponent=real-madrid').filters), '/fouls-drawn');
});

test('scatter coordinates stay finite with zeroes, empty sets and coincident points', () => {
  const empty = pressurePlot([]);
  assert.ok(empty.maxX > 0 && empty.maxY > 0);
  const opponents = report('min=90').opponents;
  const plot = pressurePlot(opponents.map(p => ({ ...p, x: 0, y: 0 })));
  assert.deepEqual(plot.dots.map(p => [p.left, p.top]), [[0, 1], [0, 1]]);
  const labels = plotLabels(plot, 'betis', 410, 240, 12, 5);
  assert.ok(labels.length <= 1);
});

test('localized fouls reports expose translated opponents but keep stable page and preview filters', () => {
  const query = 'team=international&period=year%3A2024&competition=UEFA+Euro&min=90&opponent=england';
  const sample = report(query);
  for (const [locale, path, opponent, fouls] of [
    ['fr', '/fr/fautes-subies', 'Angleterre', 'Fautes subies'],
    ['pt', '/pt/faltas-sofridas', 'Inglaterra', 'Faltas sofridas'],
    ['ca', '/ca/faltes-rebudes', 'Anglaterra', 'Faltes rebudes'],
  ] as const) {
    assert.equal(pressureHref(locale, sample.filters), path + '?' + query);
    assert.equal(pressureChart(locale, sample.filters), '/fouls-drawn/chart?locale=' + locale + '&' + query);
    const summary = chartSummary(sample, locale);
    assert.ok(summary.includes(opponent));
    assert.ok(summary.includes(fouls + ' / 90: 2,00'));
  }
});
