import assert from 'node:assert/strict';
import test from 'node:test';
import { clasicoCard } from './bigGameCard.ts';
import { clasicoAnalysis, clasicoMatches, clasicoMilestones } from './clasico.ts';
import { recordSummary, type RecordMatch } from './competitionRecords.ts';
import { buildHeadToHead } from './headToHead.ts';
import { profileForOpponent } from './opponents.ts';

function game(id: number, changes: Partial<RecordMatch> = {}): RecordMatch {
  return {
    id, date: '2025-04-26', team: 'Barcelona', type: 'Club', season: '2024/25', year: 2025,
    competition: 'Copa del Rey', round: 'Final', opponent: 'Real Madrid', goals: 0, assists: 0,
    rating: 8.1, result_score: '3-2', result_outcome: 'W', minutes: 90, ...changes,
  };
}

function report(matches: RecordMatch[]) {
  const madrid = profileForOpponent('Real Madrid', 'Club');
  assert.ok(madrid);
  const result = buildHeadToHead(madrid, matches);
  assert.ok(result);
  return result;
}

test('El Clásico counts competitive Barça games and isolates league, finals and other rounds', () => {
  const { matches } = report([
    game(1, { opponent: ' Real Madrid CF ', competition: 'La Liga' }),
    game(2, { round: 'Semi-final' }), game(3, { competition: 'Supercopa de Espana' }),
    game(4, { team: 'Spain' }), game(5, { type: 'International' }), game(6, { competition: 'Friendly' }),
    game(7, { competition: 'Friendlies (M)' }), game(8, { opponent: 'Real Madrid B' }), game(9, { competition: null }),
  ]);
  assert.deepEqual(clasicoMatches(matches, 'All').map(m => m.id), [3, 2, 1]);
  assert.deepEqual(clasicoMatches(matches, 'La Liga').map(m => m.id), [1]);
  assert.deepEqual(clasicoMatches(matches, 'Finals').map(m => m.id), [3]);
  assert.equal(clasicoAnalysis(matches).other, 1);
});

test('finals averages and share card round the half hundredth consistently, excluding missing ratings', () => {
  const games = [game(5), game(4), game(3), game(2, { rating: 7 }), game(1, { rating: null })];
  const summary = recordSummary(games);
  assert.equal(summary.ratings.average, 7.825);
  const card = clasicoCard('Finals', summary);
  assert.equal(card.average, 7.825);
  assert.equal(card.rated, 4);
  assert.equal(card.appearances, 5);
  assert.equal(card.criteria, 'Finals · 450 minutes');
});

test('two assists mean one game with a contribution, and leaving it out removes extra time too', () => {
  const games = [game(1, { goals: 1 }), game(2, { assists: 2, minutes: 120 }), game(3, { competition: 'La Liga' })];
  const { finals, without, standout } = clasicoAnalysis(games);
  assert.equal(finals.involved.length, 2);
  assert.equal(finals.totals.per90, 270 / 210);
  assert.equal(standout?.id, 2);
  assert.equal(without?.per90, 1);
  const missing = clasicoAnalysis([...games, game(4, { goals: null })]);
  assert.equal(missing.finals.totals.per90, null);
  assert.equal(missing.finals.known, 2);
  assert.equal(missing.without, null);
  assert.equal(clasicoAnalysis([]).league.totals.per90, null);
});

test('firsts use the oldest meeting, rating extrema preserve ties, and one rating cannot rank', () => {
  const rows = [game(2, { goals: 1 }), game(3, { goals: 1 }), game(1, { rating: null }), game(4, { assists: 2, rating: 6 })];
  assert.deepEqual(clasicoMilestones(report(rows)).map(({ label, match }) => [label, match.id]), [
    ['Clásico debut', 1], ['First goal', 2], ['First assist', 4],
    ['Highest rating (tie)', 3], ['Highest rating (tie)', 2], ['Lowest rating', 4],
  ]);
  assert.deepEqual(clasicoMilestones(report([game(1)])).map(row => row.label), ['Clásico debut']);
  assert.deepEqual(clasicoMilestones(report(rows), 'es').map(({ label, match }) => [label, match.id]), [
    ['Debut en el Clásico', 1], ['Primer gol', 2], ['Primera asistencia', 4],
    ['Mejor valoración (empate)', 3], ['Mejor valoración (empate)', 2], ['Peor valoración', 4],
  ]);
});
