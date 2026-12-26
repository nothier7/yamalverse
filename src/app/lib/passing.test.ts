import assert from 'node:assert/strict';
import test from 'node:test';
import { caption, chart } from '../passing/labels.ts';
import type { PassingRow } from './queries/getMatchLog';
import { matchProgression, passingHref, passingImage, passingReport, progressPair } from './passing.ts';

function game(id: number, changes: Partial<PassingRow> = {}): PassingRow {
  return {
    id, date: '2025-10-18', season: '2025/26', year: 2025, team: 'Barcelona', type: 'Club',
    competition: 'La Liga', opponent: 'Girona', result_score: '2-1', result_outcome: 'W',
    round: null, location: 'Home', minutes: 90, goals: 0, assists: 0, yellow_cards: 0,
    red_cards: 0, rating: null, take_ons_attempted: null, take_ons_successful: null,
    passes_completed: 9, passes_attempted: 10, progressive_passes: 1, progressive_carries: 4,
    pitchapi_match_id: null, pitchapi_progressive_passes: null, pitchapi_progressive_carries: null, ...changes,
  };
}

const report = (rows: PassingRow[], query = '') => passingReport(rows, new URLSearchParams(query));
const both = game(262, { pitchapi_match_id: 'm_x', pitchapi_progressive_passes: 2, pitchapi_progressive_carries: 7 });

test('pass accuracy is weighted by attempts, not match percentages; rates only use recorded minutes', () => {
  const r = report([game(1), game(2, { minutes: 45, passes_completed: 6, passes_attempted: 20 }),
    game(3, { passes_completed: null }), game(4, { passes_attempted: 0 })]);
  assert.deepEqual(r.completion, { attempted: 30, completed: 15, games: 2, minutes: 135, accuracy: 50, per90: 10 });
  assert.equal(report([game(5, { passes_completed: 0, passes_attempted: 0 })]).completion.accuracy, null);
});

test('progression sources stay separate even when both have a value for a match', () => {
  const games = [both, game(3, { progressive_carries: null }), game(4)];
  assert.deepEqual(report(games).samples, { archive: 2, pitchapi: 1 });
  assert.deepEqual(report(games).rates, { passes: 2, carries: 7 });
  assert.deepEqual(report(games, 'source=archive').total, { passes: 2, carries: 8, minutes: 180 });
  assert.equal(report([game(4)], 'source=pitchapi').rates, null);
  assert.equal(report([game(4)]).source, 'archive');
  assert.equal(matchProgression(both, 'es').length, 4);
});

test('reviewed missing values do not mask actual zeroes, unrelated rows or corrections', () => {
  const zero = { progressive_passes: 0 };
  assert.equal(progressPair(game(279, zero), 'archive'), null);
  assert.equal(progressPair(game(279), 'archive')?.passes, 1);
  assert.equal(progressPair(game(135, zero), 'archive')?.passes, 0);
  assert.equal(progressPair(game(440, zero), 'archive')?.passes, 0);
  assert.equal(progressPair({ ...both, pitchapi_match_id: null }, 'pitchapi'), null);
  assert.equal(progressPair({ ...both, pitchapi_progressive_carries: 0 }, 'pitchapi')?.carries, 0);
});

test('filtered images and page URLs preserve explicit choices, omitting inferred defaults', () => {
  const rows = [both, game(44, { type: 'International', team: 'Spain', competition: 'UEFA Euro', year: 2024 })];
  assert.equal(passingImage('en', report(rows, 'source=bad').filters), '/passing/chart?locale=en');
  const query = 'team=international&period=year%3A2024&competition=UEFA+Euro&source=archive';
  const r = report(rows, query);
  assert.equal(r.best[0].row.id, 44);
  assert.equal(passingHref('es', r.filters), '/es/pases?' + query);
  assert.equal(passingImage('es', r.filters), '/passing/chart?locale=es&' + query);
});

test('localized passing charts keep the selected source, translate match and tournament names and format rates', () => {
  const query = 'team=international&period=year%3A2024&competition=FIFA+World+Cup&source=archive';
  const r = report([game(44, { type: 'International', team: 'Spain', opponent: 'England',
    competition: 'FIFA World Cup', year: 2024, minutes: 60 })], query);
  for (const [lang, path, country, competition, metric] of [
    ['fr', '/fr/passes', 'Angleterre', 'Coupe du monde', 'Passes progressives'],
    ['pt', '/pt/passes', 'Inglaterra', 'Copa do Mundo', 'Passes progressivos'],
    ['ca', '/ca/passades', 'Anglaterra', 'Mundial', 'Passades progressives'],
  ] as const) {
    assert.equal(passingHref(lang, r.filters), path + '?' + query);
    assert.equal(passingImage(lang, r.filters), '/passing/chart?locale=' + lang + '&' + query);
    assert.equal(chart(r, lang).bars[0].label, country);
    assert.ok(caption(r, lang).includes(competition));
    assert.ok(caption(r, lang).includes(metric + ' / 90: 1,50'));
  }
});
