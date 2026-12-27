import assert from 'node:assert/strict';
import test from 'node:test';
import { buildRace, compareAt, type Game } from './careerRace.ts';
import { featuredMoment, raceMoments } from './raceMoments.ts';

function games(goals: Array<number | null>): Game[] {
  return goals.map((n,i) => ({
    type:'Club', date: '2025-01-' + String(i + 1).padStart(2, '0'),
    opponent:'Example', goals:n, assists:0, minutes:90,
  }));
}

test('cutoffs close both games together, show true swings and do not repeat a tie', () => {
  const race = buildRace(games([0,2,1,1,0,2]), games([0,1,2,1,1,1]), 'games', 'all', 'messi');
  assert.deepEqual(raceMoments(race,'ga').map(m=>[m.at,m.kind]),
    [[6,'tie'],[5,'behind'],[3,'tie'],[2,'ahead']]);
  assert.equal(featuredMoment(race)?.at, 6);
  assert.deepEqual(raceMoments(race, 'assists'), []);
  for (const m of raceMoments(race,'ga').filter(m => m.kind==='tie')) {
    const score = compareAt(race,m.at);
    assert.equal(score.yamal.ga,score.other.ga);
  }
});

test('unknown metrics cannot create ties; old changes yield to the latest common appearance', () => {
  const race = buildRace(games([2,0,1,0,0,0,0,0,0,0]), games([1,null,0,0,0,0,0,0,0]), 'games', 'all', 'messi');
  assert.deepEqual(raceMoments(race,'goals').map(m=>m.at),[1]);
  assert.equal(featuredMoment(race), null);
});
