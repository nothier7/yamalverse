import assert from 'node:assert/strict';
import test from 'node:test';
import { aggregate } from './pitchAggregate.ts';
import { planRefresh } from './pitchRefresh.ts';
import { loadMatch, parseMatch, type Fixture, type Line, type Match } from './pitchMatches.ts';

const fixture: Fixture = {
  id:'m_a', date:'2026-12-03', league:'La Liga', homeId:'home', awayId:'away',
  home:'Barcelona', away:'Opponent', score:'1-0',
};
const line: Line = {
  id:'p_1', team:'Barcelona', name:'One', minutes:90, role:'forward',
  dribbles:5, created:4, goals:1, assists:0, shots:2, carries:7, passes:4,
};
function match(n: number, patch: Partial<Line> = {}): Match {
  return {...fixture,id:'m_'+n,fetched:'2026-12-03T22:00:00Z',lines:[{...line,...patch}]};
}

test('a missing minutes report excludes only the affected player; transfers stay one player', () => {
  const games = [match(1),match(2),match(3),{...match(4,{team:'Paris'}),league:'Ligue 1'}];
  const all = aggregate(games,'2026');
  assert.equal(all.players.length,1);
  assert.equal(all.players[0].created,16);
  assert.equal(aggregate(games,'2026',true).players[0].created,12);
  const missing = match(5,{minutes:null});
  assert.equal(aggregate([...games,missing],'2026').players.length,0);
  assert.throws(()=>aggregate([...games,games[0]],'2026'), /Duplicate/);
});

test('incremental refresh handles corrections, missing fixtures and unchanged data',()=>{
  const old=match(1);
  const now=Date.parse('2026-12-03T23:00:00Z');
  assert.deepEqual(planRefresh([old],[old],now),[]);
  assert.equal(planRefresh([old],[old,match(2)],now).length,1);
  assert.equal(planRefresh([old],[{...old,score:'3-2'}],now).length,1);
  assert.equal(planRefresh([old],[old],now+86400000).length,1);
  assert.throws(()=>planRefresh([old],[],now),/missing/);
});

test('rejects mismatched match resources and never counts a missing report as a shutout',()=>{
  const r = {match_id:fixture.id};
  assert.throws(()=>parseMatch(fixture,r,{match_id:'m_other'},r,'today'), /Mismatched/);
  assert.throws(()=>parseMatch(fixture,r,r,{...r,home:{starters:[]}},'today'), /lineup/);
});

test('resolves anonymous attempts only when the player report balances by team and goal count',async()=>{
  const base = {match_id:fixture.id};
  const players = Array.from({length:22},(_,i)=>({
    player:{id:'p_'+i,name:'Player '+i},team_id:i<11?'home':'away',
    minutes_played:90,carrying:{take_ons_won:0,progressive_carries:0},
    passing:{assists:0,progressive_passes:0},creation:{chances_created:0},
  }));
  const starters = players.map(p=>({player_id:p.player.id,position_id:90}));
  const goal = {player:{id:'p_anonymous',name:''},team_id:'home',event_type:'Goal'};
  const report = (i:number) => ({...players[i],stats:[{key:'top_stats',stats:{
    'Total shots':{stat:{value:1}},Goals:{stat:{value:1}},
  }}]});
  const resources: Record<string,unknown> = {
    'advanced/players':{...base,players},
    lineups:{...base,home:{starters:starters.slice(0,11)},away:{starters:starters.slice(11)}},
    shots:{...base,periods:[{shots:[goal]}]},players:[report(1),{
      ...players[11],stats:[{key:'top_stats',stats:{'Total shots':{stat:{value:1}}}}],
    }],
  };
  const get = async (name:string)=>resources[name];
  const game=await loadMatch(fixture,get,'today');
  assert.equal(game.lines[1].goals,1);
  assert.equal(game.lines[1].shots,1);
  resources.players=[report(12)];
  await assert.rejects(loadMatch(fixture,get,'today'),/reconcile/);
  resources.players=[];
  await assert.rejects(loadMatch(fixture,get,'today'),/reconcile/);
  resources.shots={...base,periods:[{shots:[{...goal,is_own_goal:true}]}]};
  const ownGoal=await loadMatch(fixture,get,'today');
  assert.equal(ownGoal.lines.reduce((n,p)=>n+p.goals+p.shots,0),0);
});
