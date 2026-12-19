import assert from 'node:assert/strict';
import test from 'node:test';
import { buildPer90, perGame } from './per90.ts';
import type { TeamStatsMatch } from './teamStats';

const cup: TeamStatsMatch = {
  id: 1, date: '2026-07-14', season: '2025/26', year: 2026,
  competition: 'FIFA World Cup', goals: 1, assists: 0, minutes: 30,
};

test('includes every competition and calculates the overall rate from total minutes', () => {
  const rates = buildPer90([
    cup,
    { ...cup, id: 2, competition: 'UEFA Nations League', goals: 0, assists: 1, minutes: 90 },
  ]);
  assert.deepEqual(rates.allTime, [
    { competition: 'All competitions', appearances: 2, perGame: { goals: 0.5, assists: 0.5, contributions: 1 }, goals: 0.75, assists: 0.75, contributions: 1.5 },
    { competition: 'FIFA World Cup', appearances: 1, perGame: { goals: 1, assists: 0, contributions: 1 }, goals: 3, assists: 0, contributions: 3 },
    { competition: 'Nations League', appearances: 1, perGame: { goals: 0, assists: 1, contributions: 1 }, goals: 0, assists: 1, contributions: 1 },
  ]);
});

test('selects seasons independently of calendar years', () => {
  const rates = buildPer90([
    cup,
    { ...cup, id: 2, date: '2026-09-04', season: '2026/27', competition: 'WCQ', goals: 0 },
    { ...cup, id: 3, date: '2025-08-04', year: 2025, competition: 'La Liga', goals: 2 },
  ]);
  assert.deepEqual(rates.periods, { seasons: ['2025/26', '2026/27'], years: [2025, 2026] });
  assert.equal(rates.season['2025/26'][0].goals, 4.5);
  assert.equal(rates.year[2026][0].goals, 1.5);
  assert.equal(rates.season['2026/27'][1].competition, 'World Cup Qualifiers');
});

test('distinguishes a recorded zero from missing stats, no minutes and no appearances', () => {
  const rates = buildPer90([{ ...cup, goals: null }]);
  assert.deepEqual(rates.allTime[0], {
    perGame: { goals: null, assists: 0, contributions: null },
    competition: 'All competitions', appearances: 1, goals: null, assists: 0, contributions: null,
  });
  for (const minutes of [0, null]) {
    assert.deepEqual(buildPer90([{ ...cup, minutes }]).allTime[1], {
      perGame: { goals: 1, assists: 0, contributions: 1 },
      competition: 'FIFA World Cup', appearances: 1, goals: null, assists: null, contributions: null,
    });
  }
  assert.deepEqual(buildPer90([]).allTime, []);
  assert.equal(perGame({ appearances: 0, minutes: 0, goals: 0, assists: 0, contributions: 0, per90: null }).goals, null);
});

test('per-game rates count substitute appearances and respect competition and period filters', () => {
  const stats = buildPer90([cup, { ...cup, id: 2, competition: 'La Liga', goals: 0, assists: 2, minutes: 90 }]);
  assert.deepEqual(stats.allTime[0].perGame, { goals: 0.5, assists: 1, contributions: 1.5 });
  assert.equal(stats.year[2026][1].perGame.goals, 1);
  assert.equal(stats.season['2025/26'][0].goals, 0.75);
});
