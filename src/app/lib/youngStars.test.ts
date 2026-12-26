import assert from 'node:assert/strict';
import test from 'node:test';
import { capMilestones, compareStars, opponents, readStarSelection, starQuery, youngStars } from './youngStars.ts';

test('matches the four international logs at each shared appearance cutoff', () => {
  const expected = [
    [1, 0, 1, 0],
    [2, 1, 3, 0],
    [2, 1, 6, 0],
    [3, 4, 8, 1],
    [6, 7, 9, 2],
  ];
  capMilestones.forEach((caps, i) => {
    const { rows } = compareStars({ player: 'all', caps });
    assert.deepEqual(rows.map(row => row.total), expected[i]);
    for (const row of rows) {
      assert.equal(row.goals.length, caps);
      assert.ok(row.goals.every(goals => Number.isInteger(goals) && goals >= 0 && goals <= 2));
    }
  });
});

test('ages count calendar days since the last birthday, including leap days', () => {
  const early = compareStars({ player: 'vinicius', caps: 5 });
  assert.deepEqual(early.rows.map(row => row.age), ['16y 253d', '20y 363d']);
  assert.deepEqual(early.rows[1].goals, [0, 0, 0, 0, 0]);
  const full = compareStars({ player: 'all', caps: 20 });
  assert.deepEqual(full.rows.map(row => row.age), ['17y 327d', '19y 198d', '20y 192d', '22y 150d']);
  assert.deepEqual(full.rows.map(row => row.date), ['2025-06-05', '2018-07-06', '2012-08-15', '2022-12-09']);
  assert.deepEqual(full.rows[0].goals.slice(-2), [1, 2]);
  for (const profile of Object.values(youngStars)) {
    let last = profile.born;
    for (const n of capMilestones) {
      const date = profile.dates[n];
      assert.equal(new Date(date).toISOString().slice(0, 10), date);
      assert.ok(date > last);
      last = date;
    }
  }
});

test('every share link recovers the same players and milestone with Yamal first', () => {
  for (const caps of capMilestones) {
    for (const player of ['all', ...opponents] as const) {
      const selection = readStarSelection(Object.fromEntries(starQuery({ player, caps })));
      assert.deepEqual(selection, { player, caps });
      const { rows } = compareStars(selection);
      assert.equal(rows[0].name, 'Lamine Yamal');
      assert.equal(rows.length, player === 'all' ? 4 : 2);
      if (player !== 'all') assert.equal(rows[1].name, youngStars[player].name);
    }
  }
});

test('unsupported cutoffs, ambiguous filters and forged scores cannot change the record', () => {
  for (const caps of ['0', '-5', '21', '10.0', '5x', ['1', '20'], undefined]) {
    assert.deepEqual(readStarSelection({ caps, player: '__proto__' }), { player: 'all', caps: 20 });
  }
  const selection = readStarSelection({ player: ['neymar', 'vinicius'], caps: '1', goals: '99' });
  assert.deepEqual(selection, { player: 'all', caps: 1 });
  assert.equal(starQuery(selection).toString(), 'player=all&caps=1');
  assert.equal(compareStars(selection).rows[0].total, 1);
});
