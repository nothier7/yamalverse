import assert from 'node:assert/strict';
import test from 'node:test';
import { ageDays } from './careerRace.ts';
import { messiArchive } from './messiArchive.ts';
import { ronaldoArchive } from './ronaldoArchive.ts';
import { capMilestones, compareStars, opponents, readStarSelection, starQuery, youngStars } from './youngStars.ts';

test('historical scoring strips agree with every international goal, birthday and checkpoint in the race archives', () => {
  const archives = { messi: messiArchive, ronaldo: ronaldoArchive };
  for (const player of ['messi', 'ronaldo'] as const) {
    const first20 = archives[player].filter(row => row.type === 'International').slice(0, 20);
    const profile = youngStars[player];
    assert.equal(ageDays(player, profile.born), 0);
    assert.deepEqual(first20.map(row => row.goals), profile.goals);
    for (const n of capMilestones) assert.equal(profile.dates[n], first20[n - 1].date);
  }
});

test('legend presets use only senior national sides and preserve braces and hat-tricks', () => {
  const expected = [
    [1,0,0,1,0], [2,0,0,5,0], [2,2,1,12,1], [3,4,4,19,6], [6,6,7,25,8],
  ];
  capMilestones.forEach((caps, i) => {
    const query = { player: 'legends', caps: String(caps) };
    const selection = readStarSelection(query);
    assert.deepEqual(Object.fromEntries(starQuery(selection)), query);
    assert.deepEqual(compareStars(selection).rows.map(row => row.total), expected[i]);
  });
  assert.equal(youngStars.maradona.dates[10], '1979-08-02');
  assert.equal(youngStars.maradona.dates[20], '1980-12-04');
  assert.equal(youngStars.pele.goals[7], 3);
  assert.equal(youngStars.pele.goals.filter(n => n === 3).length, 4);
  assert.match(compareStars({ player: 'messi', caps: 20 }).finding, /6 goals each/);
});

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
