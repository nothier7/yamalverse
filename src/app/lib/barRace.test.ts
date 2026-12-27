import assert from 'node:assert/strict';
import test from 'node:test';
import { birthday, buildMatchup, compareAt, type Game } from './careerRace.ts';
import { barRace, raceFrame } from './barRace.ts';
import { messiArchive } from './messiArchive.ts';
import { ronaldoArchive } from './ronaldoArchive.ts';
import matches from '../../../scripts/backfills/score-sequences.json' with { type: 'json' };

const log: Game[] = matches.reports.map(g => ({
  date: g.date, type: g.team === 'Spain' ? 'International' : 'Club', opponent: g.opponent,
  goals: g.goals.filter(e => e.role === 'goal').length, assists: g.goals.filter(e => e.role === 'assist').length, minutes: null,
}));
const archive = { messi: messiArchive, ronaldo: ronaldoArchive };

test('overtakes animate only after the tie breaks; the last position holds and has no drift', () => {
  const points = (goals: number[]) => goals.map((n,i) => ({ ...log[i], goals: n }));
  const race = buildMatchup(points([0,1,1]), {rival:'messi',archive:points([1,0,0])}, 'games', 'all');
  const film = barRace({race,stat:'goals',at:3});
  const start = raceFrame(film,0);
  assert.equal(start.rows[0].player,'messi');
  const tie = film.stops.find(s=>s.at === 2);
  assert.ok(tie);
  assert.deepEqual(tie.rows.map(r=>[r.player,r.rank]),[['messi',1],['yamal',1]]);
  const moving = raceFrame(film, film.travel + 0.12);
  assert.ok(moving.rows[0].slot > 0 && moving.rows[0].slot < 1);
  const finish = raceFrame(film,film.duration);
  assert.deepEqual(finish.rows.map(r=>[r.player,r.value,r.slot]),[['yamal',2,0],['messi',1,1]]);
  assert.deepEqual(raceFrame(film,film.duration-0.5),finish);
});

test('the final video frame agrees with the real comparison in all 54 modes, scopes, metrics and matchups', () => {
  for (const rival of ['both','ronaldo','messi'] as const) {
    for (const mode of ['age','games'] as const) for (const team of ['all','club','international'] as const) {
      const race = buildMatchup(log, rival==='both'?{rival,archive}:{rival,archive:archive[rival]},mode,team);
      for (const stat of ['goals','ga','assists'] as const) for (const at of [race.min,mode==='age'?birthday(18):30,race.max]) {
        const score = compareAt(race,at);
        const film = barRace({race,stat,at});
        const end = raceFrame(film,film.duration);
        assert.equal(end.at, score.at);
        assert.ok(film.stops.every(s=>s.at<=score.at));
        for (const {player,line} of score.entries) {
          const row = end.rows.find(r=>r.player===player);
          assert.ok(row);
          assert.equal(row.value,line[stat]);
          assert.equal(row.games,line.games);
          assert.equal(row.age,line.age);
          assert.ok(row.width>=0 && row.width<=1);
        }
      }
    }
  }
});

test('unknowns remain unranked and are never animated as zeros', () => {
  const race=buildMatchup([{...log[0],goals:null}],{rival:'ronaldo',archive:archive.ronaldo},'games','all');
  const film = barRace({race,stat:'goals',at:1});
  const missing = raceFrame(film,0).rows.find(row=>row.player==='yamal');
  assert.equal(missing?.value,null);
  assert.equal(missing?.rank,null);
  assert.equal(missing?.width,0);
});
