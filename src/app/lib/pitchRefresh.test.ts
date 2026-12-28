import assert from 'node:assert/strict';
import test from 'node:test';
import { leagues } from './pitchClient.ts';
import type { Match } from './pitchMatches.ts';
import { refreshSeason } from './pitchRefresh.ts';
import { publish, readArchive, readSnapshot } from './pitchStore.ts';
import { yamalId } from './topRight.ts';

const leagueIds = Object.keys(leagues);
const base = {
  date:'2026-01-01', homeId:'home', awayId:'away', home:'Home', away:'Away',
  score:'0-0', fetched:'2026-01-06T00:00:00Z',
};
const games: Match[] = Object.values(leagues).flatMap((league, n) =>
  Array.from({length: 15}, (_, i) => ({
    ...base, league, id:'m_' + n + '_' + i,
    lines:Array.from({length: 20}, (_, j) => {
      const id = n === 1 && i < 3 && j === 0 ? yamalId : 'p_' + n + '_' + Math.floor(i/3) + '_' + j;
      return {id, name:id, team:'Home', minutes:90, role:'forward' as const,
        dribbles:0, created:0, passes:0, carries:0, goals:0, assists:0, shots:0};
    }),
  })));

function provider(path: string) {
  const [,id,...rest] = path.split('/');
  const resource = rest.join('/');
  if (path.startsWith('leagues/')) {
    const league = Object.values(leagues)[leagueIds.indexOf(id)];
    return {matches:games.filter(game=>game.league===league).map(game=>({
      id:game.id, date:game.date, status:'finished', score_home:0, score_away:0,
      home_team:{id:'home',name:'Home'}, away_team:{id:'away',name:'Away'},
    }))};
  }
  const game = games.find(g=>g.id===id);
  assert.ok(game);
  const starters = game.lines.map(line=>({player_id:line.id,position_id:80}));
  starters.push({player_id:'gk1',position_id:1},{player_id:'gk2',position_id:1});
  if (resource === 'lineups') return {match_id:id,
    home:{starters:starters.slice(0,11)},away:{starters:starters.slice(11)}};
  if (resource === 'shots') return {match_id:id,periods:[{shots:[]}]};
  assert.equal(resource,'advanced/players');
  return {match_id:id,players:game.lines.map(line=>({
    player:{id:line.id,name:line.name}, team_id:'home', minutes_played:90,
    carrying:{take_ons_won:1,progressive_carries:0}, passing:{assists:0,progressive_passes:0},
    creation:{chances_created:0},
  }))};
}

test('deadline, stalled fixture and failed same-size publication resume without partial public data', async t => {
  const originalEnv = process.env;
  process.env = {...originalEnv, NEXT_PUBLIC_SUPABASE_URL:'https://storage.invalid', SUPABASE_SERVICE_ROLE_KEY:'test'};
  t.after(()=>{ process.env = originalEnv; });
  const files = new Map<string, Blob>();
  let proof: {digest:string; checked:number} | undefined;
  let tick = Date.now();
  t.mock.method(Date, 'now', () => ++tick);
  const writes: string[] = [];
  const fetched: string[] = [];
  const deadline = new AbortController();
  let invalid = true;
  let failPublication = false;
  let staleReadback: Blob | undefined;
  t.mock.method(globalThis,'fetch',async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    if (url.hostname === 'api.pitchapi.dev') {
      const path = url.pathname.slice('/v1/'.length);
      if (path.startsWith('matches/')) fetched.push(path);
      if (path === 'matches/m_1_1/advanced/players' && invalid) {
        deadline.abort();
        return Response.json({data:{}});
      }
      return Response.json({data:provider(path)});
    }
    assert.equal(url.hostname, 'storage.invalid');
    if (url.pathname === '/rest/v1/yamal_pitch_revision') {
      const req = new Request(input,init);
      if (req.method === 'GET') return Response.json(proof ? [proof] : []);
      proof = await req.json();
      return Response.json(proof);
    }
    const file = url.pathname.split('/').at(-1)?.split('.')[0];
    assert.ok(file);
    if (init?.method === 'POST') {
      if (file === 'published') assert.equal(proof?.digest,'0'.repeat(64));
      if (failPublication && file === 'published') return Response.json({message:'offline'},{status:503});
      files.set(file, await new Response(init.body).blob());
      writes.push(file);
      return Response.json({});
    }
    return new Response(file === 'published' && staleReadback ? staleReadback : files.get(file));
  });
  await publish('2026', games.map(g=>g.id==='m_1_0' || g.id==='m_1_1' ? {...g,score:'1-0'} : g));
  const before = await readSnapshot('2026',false);
  writes.length = 0;
  const partial = await refreshSeason('test',deadline.signal);
  assert.equal(partial.updated,1);
  assert.equal(partial.remaining,1);
  assert.deepEqual(writes,['matches']);
  const archive = await readArchive('2026');
  assert.equal(archive.matches.find(g=>g.id==='m_1_0')?.score,'0-0');
  assert.equal(archive.matches.find(g=>g.id==='m_1_1')?.score,'1-0');
  assert.deepEqual(await readSnapshot('2026',false),before);

  fetched.length = 0;
  assert.deepEqual(await refreshSeason('test'),{updated:0,remaining:1,failed:1});
  assert.deepEqual(writes,['matches']);
  invalid = false;
  failPublication = true;
  await assert.rejects(refreshSeason('test'),/Cannot store published/);
  assert.equal(proof?.digest,'0'.repeat(64));
  await assert.rejects(refreshSeason('test'),/publication in progress/);
  tick += 300_001;
  assert.deepEqual(writes,['matches','matches']);
  assert.deepEqual(await readSnapshot('2026',false),before);
  assert.ok(fetched.every(path=>path.startsWith('matches/m_1_1/')));

  fetched.length = 0;
  failPublication = false;
  assert.equal((await refreshSeason('test')).remaining,0);
  assert.equal(proof?.digest,'f'.repeat(64));
  for (const liga of [false,true]) {
    const after = await readSnapshot('2026',liga);
    assert.equal(after.players.find(p=>p.id===yamalId)?.dribbles,2);
  }
  assert.equal((await refreshSeason('test')).updated,0);
  assert.deepEqual(fetched,[]);
  assert.deepEqual(writes,['matches','matches','published']);

  // A correction can change both cohorts without changing match counts.
  // Simulate a stale CDN read after the real object was already overwritten.
  staleReadback = files.get('published');
  await assert.rejects(publish('2026', games), /readback did not match/);
  assert.equal(proof?.digest, '0'.repeat(64));
  const count = writes.length;
  await assert.rejects(publish('2026', archive.matches), /publication in progress/);
  assert.equal(writes.length, count);
  staleReadback = undefined;
  tick += 300_001;
  await publish('2026', games, 'reconcile');
  assert.equal(proof?.digest, 'f'.repeat(64));
  assert.deepEqual(writes.slice(count), ['published']);
});
