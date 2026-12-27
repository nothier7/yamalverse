import test from 'node:test';
import assert from 'node:assert/strict';
import { worldCupCopy, worldCupRuns, gameLabels } from './worldCup.ts';
import { worldCupMoments } from '../competitions/worldCupMoments.ts';
import type { RecordMatch } from './competitionRecords.ts';

test('FIFA events are a separate eight-match series, with no imputed peak speed or blocks', () => {
  const matches = worldCupMoments.map(item => fixture({ ...item, result_score: item.score }));
  const [run] = worldCupRuns(matches);
  assert.equal(run.peakSpeed, 32.9);
  assert.equal(worldCupMoments.reduce((total, game) => total + game.fifa.metres, 0), 64219.4);
  assert.equal(worldCupMoments.reduce((total, game) => total + game.fifa.sprints, 0), 262);
  assert.deepEqual(run.games.map(g => g.moment?.fifa.blocks), [0, 3, 1, 1, 3, 1, 1, 2]);
  assert.deepEqual(run.games.map(g => g.moment?.fifa.topSpeed), [29.0, 32.3, 31.4, 32.8, 31.3, 31.8, 32.9, 31.3]);
  assert.equal(worldCupRuns([...matches, fixture({ id: 99 })])[0].peakSpeed, null);
});

function fixture(changes: Partial<RecordMatch>): RecordMatch {
  return { id: 308, team: 'Spain', type: 'International', competition: 'FIFA World Cup', opponent: 'Saudi Arabia',
    date: '2026-06-21', round: 'Group Stage\n', result_score: '4–0', result_outcome: 'W', minutes: 45, goals: 1,
    assists: 0, rating: '8.2', season: null, year: 2026, ...changes };
}

test('a run separates editions and qualifiers, shows Spain first and does not assume a title', () => {
  const games = [fixture({ id: 314, date: '2026-07-19', round: 'Final', result_score: '1-0',
    opponent: 'Argentina', minutes: 120, rating: null, goals: 0 }), fixture({}), fixture({ id: 409,
      date: '2030-06-01', year: 2030 }), fixture({ id: 200, competition: 'WCQ' })];
  const [next, run] = worldCupRuns(games);
  assert.equal(next.won, false);
  assert.equal(next.games[0].moment, undefined);
  assert.equal(run.won, true);
  assert.deepEqual(run.games.map(g => g.match.id), [308, 314]);
  assert.equal(run.totals.minutes, 165);
  assert.equal(run.ratings.count, 1);
  assert.equal(run.ratings.average, 8.2);
  assert.deepEqual(gameLabels(run.games[0], 'es'), { opponent: 'Arabia Saudí', score: '4–0', rating: '8,2', stage: 'Fase de grupos' });
  assert.equal(gameLabels(run.games[1], 'en').rating, '–');
  assert.equal(worldCupRuns([fixture({ round: 'Final', result_outcome: 'L' })])[0].won, false);
  assert.deepEqual(worldCupRuns([]), []);
});

test('every published moment needs its original fixture, score and goal credits', () => {
  assert.equal(new Set(worldCupMoments.map(m => m.id)).size, 8);
  for (const item of worldCupMoments) {
    const match = fixture({ ...item, result_score: item.score });
    assert.equal(worldCupRuns([match])[0].games[0].moment, item);
    for (const changes of [{ opponent: 'XXX' }, { result_score: '0-8' }, { assists: null }, { goals: 2 }]) {
      assert.equal(worldCupRuns([{ ...match, ...changes }])[0].games[0].moment, undefined);
    }
  }
});

test('search copy names a lone scoring opponent only when the record is complete', () => {
  assert.match(worldCupCopy([fixture({})], 'en').description, /against Saudi Arabia/);
  assert.match(worldCupCopy([fixture({})], 'es').description, /contra Arabia Saudí/);
  assert.doesNotMatch(worldCupCopy([fixture({ goals: null })], 'en').title, /0 goals|null/);
  assert.doesNotMatch(worldCupCopy([fixture({}), fixture({ id: 100, goals: null })], 'en').description, /against/);
});
