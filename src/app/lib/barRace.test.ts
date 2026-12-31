import assert from 'node:assert/strict';
import test from 'node:test';
import { ageInMonths, birthday, buildMatchup, compareAt, type Game } from './careerRace.ts';
import { autoPacing, barRace, raceFrame } from './barRace.ts';
import { gameCheckpoints, raceMotion, sampleMotion } from './raceMotion.ts';
import { messiArchive } from './messiArchive.ts';
import { ronaldoArchive } from './ronaldoArchive.ts';
import matches from '../../../scripts/backfills/score-sequences.json' with { type: 'json' };

const log: Game[] = matches.reports.map(g => ({
  date: g.date, type: g.team === 'Spain' ? 'International' : 'Club', opponent: g.opponent,
  goals: g.goals.filter(e => e.role === 'goal').length, assists: g.goals.filter(e => e.role === 'assist').length, minutes: null,
}));
const archive = { messi: messiArchive, ronaldo: ronaldoArchive };

test('appearance cadence scales with length and preserves the last partial group',()=>{
  assert.deepEqual(gameCheckpoints(208),[1,20,40,60,80,100,120,140,160,180,200,208]);
  assert.deepEqual(gameCheckpoints(40,10),[1,10,20,30,40]);
  assert.deepEqual(gameCheckpoints(61),[1,10,20,30,40,50,60,61]);
  assert.deepEqual(gameCheckpoints(1),[1]);
});

test('the scanner reaches long bars before short bars and only a scoring row flashes',()=>{
  const film=raceMotion([
    {at:0,rows:[{player:'leader',value:80},{player:'next',value:10},{player:'idle',value:8}]},
    {at:1,rows:[{player:'leader',value:100},{player:'next',value:30},{player:'idle',value:8}]},
  ]);
  const middle=sampleMotion(film,1+film.interval*0.32);
  assert.ok(middle.rows[0].value>80);
  assert.equal(middle.rows[1].value,10);
  assert.ok(middle.rows[0].flash>0);
  assert.equal(middle.rows[1].flash,0);
  const later=sampleMotion(film,1+film.interval*0.5);
  assert.ok(later.rows[1].value>10 && later.rows[1].value<30);
  assert.ok(later.rows[1].flash>0);
  assert.equal(later.rows[2].flash,0);
  assert.equal(later.rows[2].width,middle.rows[2].width);
  assert.ok(later.sweep>middle.sweep && later.sweep<1);
  assert.equal(sampleMotion(film,1+film.interval*0.61).sweep,1);
});

test('four-second intervals keep the selected length cap and respect an explicit runtime',()=>{
  const points=Array.from({length:20},(_,at)=>({at,rows:[{player:'p',value:at}]}));
  assert.equal(raceMotion(points.slice(0,12)).interval,4);
  assert.equal(raceMotion(points).duration,60);
  assert.equal(raceMotion(points,15).duration,15);
});

test('an overtake waits for the challenger to take the lead on screen',()=>{
  const film=raceMotion([
    {at:0,rows:[{player:'nusa',value:36},{player:'olise',value:32}]},
    {at:1,rows:[{player:'nusa',value:43},{player:'olise',value:52}]},
  ]);
  const samples=Array.from({length:121},(_,i)=>sampleMotion(film,1+film.interval*i/120));
  const moving=samples.find(({rows})=>rows[0].player==='olise' && rows[0].slot<1);
  assert.ok(moving);
  assert.ok(moving.rows[0].value>moving.rows[1].value);
  assert.ok(moving.rows[0].slot>0);
  assert.equal(samples.at(-1)?.rows[0].slot,0);
});

test('a temporary lead between two rounded counter ticks cannot trigger a pass',()=>{
  const film=raceMotion([
    {at:80,rows:[{player:'yamal',value:36},{player:'messi',value:32}]},
    {at:100,rows:[{player:'yamal',value:49},{player:'messi',value:53}]},
    {at:208,rows:[{player:'yamal',value:148},{player:'messi',value:148}]},
  ]);
  for(let i=1;i<=240;i++) {
    const [messi,yamal]=sampleMotion(film,1+film.interval*i/240).rows;
    if(messi.slot<1) assert.ok(messi.value>yamal.value);
  }
});

test('age milestones use each date of birth, including birthdays separated by leap years',()=>{
  const games=(dates:string[])=>dates.map(date=>({...log[0],date,goals:1}));
  const race=buildMatchup(games(['2023-04-29','2025-01-13','2025-01-14','2025-05-04']),
    {rival:'both',archive:{
      messi:games(['2004-12-24','2004-12-25','2005-08-14']),
      ronaldo:games(['2002-08-05','2002-08-06','2003-01-10']),
    }},'age','all');
  const film=barRace({race,stat:'goals',at:race.max});
  assert.deepEqual([...film.milestones.values()],[undefined,192,198,204,210,undefined]);
  const checkpoint=film.stops.find(s=>s.at===ageInMonths('yamal',210));
  assert.ok(checkpoint);
  for(const row of checkpoint.rows) {
    assert.equal(row.age,ageInMonths(row.player,210));
    assert.equal(row.value,row.player==='yamal'?2:1);
  }
  assert.equal(film.stops.at(-1)?.at,race.max);
  const custom=barRace({race,stat:'goals',at:race.max,pace:{...autoPacing,months:3,seconds:45}});
  assert.ok(custom.stops.length>film.stops.length);
  assert.equal(custom.duration,45);
  assert.deepEqual(custom.stops.at(-1),film.stops.at(-1));
});

test('returning leader gets only the interval gain; seek, roll and final hold are deterministic',()=>{
  const race=raceMotion([
    {at:0,rows:[{player:'first',value:50}]},
    {at:1,rows:[{player:'return',value:60,previous:39},{player:'first',value:50}]},
  ]);
  const t=race.travel+race.interval*0.20;
  const frame=sampleMotion(race,t);
  assert.equal(frame.rows[0].gain,21);
  assert.ok(frame.rows[0].value>39 && frame.rows[0].value<60);
  assert.equal(frame.rows[1].gain,0);
  const end=sampleMotion(race,race.duration);
  assert.equal(end.glow,0);
  assert.equal(end.rows[0].value,60);
  assert.deepEqual(sampleMotion(race,t),frame);
});

test('an idle rival holds position on the scale while the leader grows', () => {
  const points = (goals: number[]) => goals.map((n,i) => ({ ...log[i], goals: n }));
  const race = buildMatchup(points([4,2]), {rival:'messi',archive:points([2,0])}, 'games', 'all');
  const film = barRace({race,stat:'goals',at:2});
  const [before,after] = film.stops;
  assert.equal(before.rows[1].width,after.rows[1].width);
  assert.ok(before.rows[0].width < after.rows[0].width && after.rows[0].width < 1);
});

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
