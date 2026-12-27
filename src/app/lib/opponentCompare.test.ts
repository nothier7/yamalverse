import assert from 'node:assert/strict';
import test from 'node:test';
import type { RecordMatch } from './competitionRecords.ts';
import { compareOpponents, compareQuery, validComparisonPreview } from './opponentCompare.ts';

function game(id: number, opponent: string, change: Partial<RecordMatch> = {}): RecordMatch {
  return {
    id, date: '2026-01-12', year: 2026, season: '2025/26', team: 'Barcelona', type: 'Club',
    competition: 'La Liga', round: '1', goals: 0, assists: 1, rating: '7.8', minutes: 90,
    result_score: '1–0', result_outcome: 'W', opponent, ...change,
  };
}

const cup = { competition: 'Copa del Rey', round: 'Semifinals' };
const spain = { type: 'International', team: 'Spain', competition: 'Friendly' } as const;
const rows = [
  game(1, 'Real Madrid CF', { rating: null }),
  game(2, 'Real Madrid', { ...cup, goals: 1, minutes: 45 }),
  game(3, 'Real Madrid', { competition: 'Club Friendly', goals: 6 }),
  game(4, 'Atleti', { ...cup, season: '2024/25', assists: null }),
  game(5, 'Paris S-G'), game(6, 'PSG', { ...cup, rating: 0 }),
  game(7, 'France', spain), game(8, 'Germany', { ...spain, year: 2024 }),
];

test('opponent comparison combines aliases, excludes club friendlies and uses only available ratings', () => {
  const report = compareOpponents(rows, new URLSearchParams());
  assert.ok(report);
  assert.equal(report.left.name, 'Real Madrid');
  assert.equal(report.right.name, 'Atlético Madrid');
  assert.equal(report.choices.length, 3);
  assert.deepEqual(report.left.ratings, { average: 7.8, count: 1 });
  assert.equal(report.left.totals.appearances, 2);
  assert.equal(report.left.totals.per90, 2);
  assert.equal(report.right.totals.assists, null);
  assert.equal(report.right.totals.per90, null);
});

test('both sides honor a shared club season and stage; empty samples are not zero-goal performances', () => {
  const query = new URLSearchParams('left=psg&right=atletico-madrid&season=2025-26&stage=knockouts');
  const report = compareOpponents(rows, query);
  assert.ok(report);
  assert.deepEqual(report.left.matches.map(m => m.id), [6]);
  assert.equal(report.left.ratings.average, null);
  assert.equal(report.right.totals.appearances, 0);
  assert.equal(report.right.totals.goals, null);
  assert.equal(report.right.totals.per90, null);
  assert.equal(compareQuery(report.filters).toString(), query.toString());
});

test('Spain compares calendar years and does not leak club seasons', () => {
  const report = compareOpponents(rows, new URLSearchParams('team=international&season=2025-26&year=2024'));
  assert.ok(report);
  assert.equal(report.left.name, 'France');
  assert.equal(report.right.name, 'Germany');
  assert.equal(report.left.matches.length, 0);
  assert.equal(report.right.matches.length, 1);
  assert.equal(compareQuery(report.filters).toString(), 'team=international&left=france&right=germany&year=2024');
});

test('bad selections resolve to a distinct pair; forged, duplicate and unsupported preview parameters fail', () => {
  const report = compareOpponents(rows, new URLSearchParams('left=psg&right=psg&year=2026&stage=x'));
  assert.ok(report);
  assert.notEqual(report.left.slug, report.right.slug);
  const query = compareQuery(report.filters);
  assert.equal(query.has('year'), false);
  assert.equal(query.has('stage'), false);
  query.set('locale', 'es');
  assert.ok(validComparisonPreview(query, report.filters, 'es'));
  for (const extra of ['&goals=99', '&left=psg', '&locale=en', '&stage=finals']) {
    assert.equal(validComparisonPreview(new URLSearchParams(query + extra), report.filters, 'es'), false);
  }
  assert.equal(compareOpponents([game(1, 'Real Madrid')], query), null);
});
