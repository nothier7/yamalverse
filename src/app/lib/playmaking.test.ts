import test from 'node:test';
import assert from 'node:assert/strict';
import { chartAlt, definitions } from '../playmaking/labels.ts';
import type { PerformanceRow } from './queries/getMatchLog';
import type { RankingSnapshot } from './bigGames';
import { chartHref, metricLine, playHref, playmakingReport, playParams } from './playmaking.ts';

function game(id: number, data: Partial<PerformanceRow>): PerformanceRow {
  return {
    id, date: '2024-09-13', competition: 'La Liga', location: 'Away', team: 'Barcelona', opponent: 'Real Madrid',
    result_score: '0–0', result_outcome: 'D', goals: 0, assists: 0, minutes: 90, yellow_cards: 0, red_cards: 0,
    rating: null, type: 'Club', season: '2024/25', year: 2024, round: 'Matchweek 5',
    take_ons_successful: null, take_ons_attempted: null, key_passes: null, big_chances_created: null,
    duels_won: null, duels_attempted: null, fouls_drawn: null, crosses_completed: null, crosses_attempted: null, ...data,
  };
}

const log = [
  game(1, { key_passes: 4, minutes: 45, crosses_attempted: 4, crosses_completed: 1 }),
  game(2, { key_passes: 0, opponent: 'Girona', crosses_completed: 0, crosses_attempted: 1 }),
  game(3, { key_passes: null, assists: 1, crosses_completed: 2, opponent: 'Valencia' }),
  game(4, { type: 'International', team: 'Spain', opponent: 'England', date: '2024-07-14',
    minutes: 60, key_passes: 2, assists: 1 }),
];

const rankings: RankingSnapshot[] = [
  { kind: 'uefa', season: '2024/25', edition: '2023/24', ranks: { 'real madrid': 2, girona: 15 }, source: '' },
  { kind: 'fifa', published: '2024-06-20', through: '2024-07-18', ranks: { england: 5 }, source: '' },
];
const report = (query: string) => playmakingReport(log, new URLSearchParams(query), rankings);

test('uses aggregate covered minutes, distinguishing missing, zero and unavailable minutes', () => {
  const rows = [...log.slice(0, 3), game(5, { minutes: null, key_passes: 1 })];
  assert.deepEqual(metricLine(rows, 'key-passes'), {
    total: 5, per90: 360 / 135, minutes: 135, count: 3, ratedCount: 2, games: 4,
  });
  assert.equal(metricLine(rows, 'assists').total, 1);
  assert.equal(metricLine(rows, 'assists').per90, 1 / 2.5);
  assert.equal(metricLine(rows, 'big-chances').total, null);
  assert.equal(metricLine(rows, 'big-chances').per90, null);
  assert.equal(metricLine([game(6, { key_passes: 3, minutes: 0 })], 'key-passes').per90, null);
  assert.equal(metricLine([log[1]], 'key-passes').per90, 0);
});

test('groups club seasons and international years separately and compares matching opponents only', () => {
  const all = report('');
  assert.deepEqual(all.series.map(p => [p.id, p.line.games]), [['season:2024/25', 3], ['year:2024', 1]]);
  assert.equal(all.ranked.games, 2);
  assert.equal(all.ranked.total, 6);
  assert.equal(all.remaining.games, 2);
  assert.equal(all.remaining.per90, 0);
  const club = report('team=club&top=15');
  assert.equal(club.ranked.games, 2);
  assert.equal(club.remaining.per90, null);
  assert.equal(club.remaining.games, 1);
  assert.equal(club.series.length, 1);
  assert.equal(report('period=year:2024').line.total, 2);
  assert.deepEqual(all.best.map(g => g.row.id), [1, 4]);
  assert.deepEqual(report('stat=big-chances').best, []);
});

test('accurate crossing totals can be known even when accuracy cannot be computed for that game', () => {
  const crosses = report('stat=crosses');
  assert.equal(crosses.line.total, 3);
  assert.equal(crosses.line.count, 3);
  assert.deepEqual(crosses.accuracy, { completed: 1, attempts: 5, matches: 2 });
});

test('canonical filtered images and shared views preserve valid selections without tracking', () => {
  const { filters } = report('utm_source=statcard&stat=assists&top=20&mode=total&period=season:2024/25&team=club');
  const query = 'team=club&period=season%3A2024%2F25&stat=assists&top=20&mode=total';
  assert.equal(playHref('en', filters), '/playmaking?' + query);
  assert.equal(playHref('es', filters), '/es/creacion-de-juego?' + query);
  assert.equal(chartHref('es', filters), '/playmaking/chart?locale=es&' + query);
  assert.deepEqual(report(playParams(filters).toString()).filters, filters);
  const malformed = report('team=international&period=season:2024/25&mode=bad&top=4&stat=arbitrary');
  assert.equal(playHref('en', malformed.filters), '/playmaking?team=international');
  assert.equal(playHref('en', report('period=season:2029/30').filters), '/playmaking');
});

test('localized playmaking links and previews preserve the selection and describe the same metric', () => {
  const query = 'team=international&period=year%3A2024&stat=assists&top=20';
  const r = report(query);
  for (const [lang, path, team, metric] of [
    ['fr', '/fr/creation', 'Espagne', 'Passes décisives'],
    ['pt', '/pt/criacao', 'Espanha', 'Assistências'],
    ['ca', '/ca/creacio', 'Espanya', 'Assistències'],
  ] as const) {
    assert.equal(playHref(lang, r.filters), path + '?' + query);
    assert.equal(chartHref(lang, r.filters), '/playmaking/chart?locale=' + lang + '&' + query);
    assert.ok(chartAlt(r, lang).includes(team + ' · 2024 · ' + metric));
    assert.ok(chartAlt(r, lang).includes('Top 20: 1,50'));
    assert.notEqual(definitions[lang].assists, definitions.en.assists);
  }
});
