import assert from 'node:assert/strict';
import test from 'node:test';
import { rankPlayers } from '../games/rankData.ts';
import { rankPositions, rankRound, rankScore, swapMove, validRankMove } from '../games/rankRules.ts';
import boards from './leagueRaceData.json' with { type: 'json' };

test('the frozen player pool agrees with the end-of-season leaderboard where they overlap', () => {
  const frame = boards.find(board => board.id === 'season-2025')?.frames.at(-1);
  assert.ok(frame);
  const roster = new Map(rankPlayers.map(player => [player.name, player]));
  assert.equal(roster.size, rankPlayers.length);
  for (const player of rankPlayers) {
    assert.ok(player.name && player.team && Number.isInteger(player.minutes) && player.minutes > 0);
    for (const stat of [player.goals, player.dribbles, player.created]) assert.ok(Number.isInteger(stat) && stat >= 0);
  }
  for (const key of ['goals', 'dribbles', 'created'] as const) {
    assert.ok(frame[key].some(player => roster.has(player.name)));
    for (const { name, value } of frame[key]) {
      const player = roster.get(name);
      if (player) assert.equal(player[key], value);
    }
  }
});

test('daily and practice drafts have five clubs, no ties, and an attainable perfect answer', () => {
  const categories = new Set<string>();
  const draws = new Set<string>();
  for (const first of [20_818, -2_147_483_648, -Number.MAX_SAFE_INTEGER]) {
    for (let day = first; day < first + 1827; day++) {
      const round = rankRound(day);
      assert.deepEqual(round, rankRound(day));
      const { players, metric, answer } = round;
      categories.add(metric);
      const key = metric + players.map(p => p.name).join('/');
      assert.ok(!draws.has(key));
      draws.add(key);
      assert.equal(players.length, 5);
      assert.equal(new Set(players.map(p => p.team)).size, 5);
      const totals = players.map(player => player[metric]);
      assert.equal(new Set(totals).size, 5);
      const sorted = [...totals].sort((a, b) => b - a);
      assert.deepEqual(answer, [...totals.map(value => sorted.indexOf(value)), 5]);
      for (const [i, choice] of answer.entries()) assert.ok(validRankMove(day, answer.slice(0, i), choice));
      assert.equal(rankScore(day, answer), 5);
    }
  }
  assert.deepEqual([...categories].sort(), ['created', 'dribbles', 'goals']);
});

test('one swap can target any two positions and changes only those two placements', () => {
  const day = 20_818;
  const { answer } = rankRound(day);
  const codes = new Set<number>();
  for (let a = 0; a < 5; a++) {
    assert.equal(swapMove(a, a), null);
    for (let b = a + 1; b < 5; b++) {
      const move = swapMove(a, b);
      assert.ok(move !== null && move > 5);
      assert.equal(move, swapMove(b, a));
      codes.add(move);
      const placements = answer.slice(0, 5).map(slot => slot === a ? b : slot === b ? a : slot);
      assert.equal(rankScore(day, [...placements, 5]), 3);
      assert.deepEqual(rankPositions([...placements, move]), answer.slice(0, 5));
      assert.equal(rankScore(day, [...placements, move]), 5);
    }
  }
  assert.equal(codes.size, 10);
  assert.equal(rankScore(day, [...answer.slice(0, 5).map(slot => (slot + 1) % 5), 5]), 0);
});

test('partial, duplicate, corrupt and post-game moves cannot produce a score', () => {
  const day = 20_818;
  const { answer } = rankRound(day);
  const slots = answer.slice(0, 5);
  for (const invalid of [-1, 0.5, 5, NaN, Infinity]) {
    assert.equal(validRankMove(day, [], invalid), false);
    assert.equal(rankScore(day, [invalid, ...answer.slice(1)]), null);
  }
  for (const invalid of [0, 4, 6.5, 16, NaN, Infinity]) {
    assert.equal(validRankMove(day, slots, invalid), false);
    assert.equal(rankScore(day, [...slots, invalid]), null);
  }
  assert.equal(validRankMove(day, [0], 0), false);
  assert.equal(validRankMove(day, answer, 5), false);
  assert.equal(rankScore(day, [0, 1, 2, 3, 3, 5]), null);
  assert.equal(rankScore(day, [...answer, 5]), null);
  assert.equal(rankScore(day, slots), null);
  assert.equal(rankScore(day, []), null);
});
