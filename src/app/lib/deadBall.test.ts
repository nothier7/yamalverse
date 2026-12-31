import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  cycle, freeKick, kickScore, packKick, rhythm, shotPath, sweetSpot, unpackKick, validKickMove,
  type Kick, type Strike,
} from '../games/kickRules.ts';

test('a saved strike preserves the exact aim, bend and frame, but cannot add a sixth shot', () => {
  const strike = { aim: { x: 320, y: 160 }, bend: 0, tick: 1199 };
  assert.deepEqual(unpackKick(295490399), strike);
  assert.equal(packKick(strike), 295490399);
  for (const bend of [-1, 0, 1]) {
    for (const aim of [{ x: 123, y: 54 }, { x: 517, y: 185 }]) {
      const move = packKick({ aim, bend, tick: 0 });
      assert.equal(validKickMove(20818, [], move), true);
      assert.deepEqual(unpackKick(move), { aim, bend, tick: 0 });
    }
  }
  for (const move of [-1, NaN, Infinity, 1.5, 0, 295490399.5,
    packKick({ ...strike, aim: { x: 518, y: 120 } }),
    packKick({ ...strike, aim: { x: 340, y: 53 } })]) {
    assert.equal(validKickMove(20818, [], move), false);
  }
  assert.equal(validKickMove(20818, Array(5).fill(295490399), 295490399), false);
});

test('curl beats the wall, but not the keeper; bad timing can miss high or wide', () => {
  const kick: Kick = {
    start: 320, index: 0, phase: 0, wall: [{ x: 296, y: 119 }, { x: 344, y: 119 }],
  };
  const shoot = (x: number, y: number, bend = 0, tick = 0) => shotPath(kick, { aim: { x, y }, bend, tick });
  const blocked = shoot(320, 155);
  assert.equal(blocked.verdict, 'Wall');
  assert.ok(blocked.end < 1);
  assert.equal(shoot(320, 155, -1).verdict, 'Saved');
  assert.equal(shoot(123, 120).verdict, 'Woodwork');
  assert.equal(shoot(148, 120, 0, 180).verdict, 'Wide');
  assert.equal(shoot(300, 68, 0, 60).verdict, 'Over');
  const goal = shoot(200, 146, -1);
  assert.equal(goal.verdict, 'Goal');
  assert.deepEqual(goal.position(goal.end), { x: 200, y: 146 });
});

function findGoal(kick: Kick): Strike {
  // Only use timing windows and targets a player can actually hit.
  for (let tick = 0; tick < cycle; tick += 5) {
    if (Math.abs(rhythm(kick, tick).needle) > sweetSpot) continue;
    for (const x of [151, 489, 220, 420, 320]) {
      for (const y of [82, 118, 157]) {
        for (const bend of [0, -1, 1]) {
          const shot = { aim: { x, y }, bend, tick };
          if (shotPath(kick, shot).verdict === 'Goal') return shot;
        }
      }
    }
  }
  assert.fail('No reachable goal for ' + JSON.stringify(kick));
}

test('a perfect score is reachable across two years of dailies and practice seeds', () => {
  for (let n = 0; n < 730; n++) {
    for (const day of [20818 + n, -1_000_000 - n]) {
      const moves: number[] = [];
      for (let index = 0; index < 5; index++) {
        const choice = packKick(findGoal(freeKick(day, index)));
        assert.equal(validKickMove(day, moves, choice), true);
        assert.equal(kickScore(day, moves), null);
        moves.push(choice);
      }
      assert.equal(kickScore(day, moves), 5);
    }
  }
});

test('waiting for perfect timing cannot routinely beat the daily with a fixed top corner', () => {
  for (const x of [136, 504]) {
    for (const bend of [-1, 0, 1]) {
      let sweeps = 0;
      for (let day = 20818; day < 20918; day++) {
        const scoredAll = [0, 1, 2, 3, 4].every(index => {
          const kick = freeKick(day, index);
          for (let tick = 0; tick < cycle; tick += 10) {
            if (Math.abs(rhythm(kick, tick).needle) > sweetSpot) continue;
            if (shotPath(kick, { aim: { x, y: 64 }, bend, tick }).verdict === 'Goal') return true;
          }
          return false;
        });
        if (scoredAll) sweeps++;
      }
      assert.ok(sweeps < 10, 'same corner and bend beat ' + sweeps + ' of 100 sets');
    }
  }
});

test('well-timed shots reward skill and the final two kicks are harder than the first two', () => {
  // Compare identical aim grids across full rhythm cycles rather than depending
  // on one fixture, a random playthrough or the wall size in the implementation.
  const rates = [0, 1, 2, 3, 4].map(index => {
    const timed = { attempts: 0, goals: 0 };
    const late = { attempts: 0, goals: 0 };
    for (let day = 20818; day < 20842; day++) {
      const kick = freeKick(day, index);
      for (let tick = 0; tick < cycle; tick += 10) {
        const error = Math.abs(rhythm(kick, tick).needle);
        if (error > sweetSpot && error < .85) continue;
        const sample = error <= sweetSpot ? timed : late;
        for (const x of [145, 230, 320, 410, 495]) {
          for (const y of [75, 115, 165]) {
            for (const bend of [-1, 0, 1]) {
              sample.attempts++;
              if (shotPath(kick, { aim: { x, y }, bend, tick }).verdict === 'Goal') sample.goals++;
            }
          }
        }
      }
    }
    const rate = timed.goals / timed.attempts;
    assert.ok(rate > 1.5 * late.goals / late.attempts, 'timing advantage lost on kick ' + (index + 1));
    return rate;
  });
  assert.ok(Math.max(rates[3], rates[4]) < Math.min(rates[0], rates[1]));
});
