import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMatchup, compareAt, type Game } from './careerRace.ts';
import { raceMarkers } from './raceGraphic.ts';

const game = (goals:number|null): Game => ({
  date: '2024-02-02', type: 'Club', minutes: 90, goals, assists: 0, opponent: 'Opponent',
});

function markers(a: number|null,b: number,c: number) {
  const race = buildMatchup([game(a)], { rival:'both', archive:{ messi:[game(b)], ronaldo:[game(c)] } }, 'games','club');
  return raceMarkers({ score: compareAt(race, 1), stat:'goals', y:n=>100-n, min:0,max:100,spacing:24 });
}

test('tied and close totals keep true values and positions while separating their labels', () => {
  for (const v of [0,1,49,99,100]) {
    const [first,second,last] = markers(v,v,v);
    assert.deepEqual([first.ties,second.ties,last.ties],[2,1,0]);
    assert.deepEqual([first.at,second.at,last.at],[100-v,100-v,100-v]);
    assert.ok(first.label >= 0 && last.label <= 100);
    assert.ok(second.label-first.label >= 24 && last.label-second.label >= 24);
  }
  const close = markers(5,9,7);
  assert.deepEqual(close.map(m=>m.player), ['messi','ronaldo','yamal']);
  assert.deepEqual(close.map(m=>m.at), [91,93,95]);
  assert.deepEqual(close.map(m=>m.label), [52,76,100]);
});

test('an unknown total is not rendered as a zero', () => {
  assert.deepEqual(markers(null,0,1).map(m=>[m.player,m.value]), [['ronaldo',1],['messi',0]]);
});
