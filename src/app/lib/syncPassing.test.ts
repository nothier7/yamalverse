import assert from 'node:assert/strict';
import test from 'node:test';
import { passingFixture, passingLine, syncPassing } from './syncPassing.ts';

const row = {
  id: 261, date: '2025-10-01', competition: 'Champions Lg', season: '2025/26', team: 'Barcelona',
  opponent: 'Paris S-G', location: 'Home', result_score: '1–2', minutes: 90,
};
const game = {
  id: 'm_test', date: row.date, status: 'finished', score_home: 1, score_away: 2,
  home_team: { id: 't_32jSEF', name: 'Barcelona' }, away_team: { id: 't_41iFW3', name: 'Paris Saint-Germain' },
};
const data = { league: { id: 'l_0bfbkO', season: '2025/2026' }, matches: [game] };
const player = {
  player: { id: 'p_2e0FPo', name: 'Lamine Yamal' }, team_id: game.home_team.id, minutes_played: 97,
  passing: { progressive_passes: 0 }, carrying: { progressive_carries: 4 },
};
const stats = { match_id: game.id, players: [player] };
const values = { pitchapi_match_id: game.id, pitchapi_progressive_passes: 0, pitchapi_progressive_carries: 4 };

test('only unique, finished, exactly matched fixtures are accepted', () => {
  assert.deepEqual(passingFixture(row, data), { id: game.id, teamId: player.team_id });
  for (const patch of [{ opponent: 'Real Madrid' }, { location: 'Away' }, { date: '2025-10-02' },
    { result_score: '2-1' }, { competition: 'La Liga' }, { season: '2026/27' }, { team: 'Spain' }]) {
    assert.throws(() => passingFixture({ ...row, ...patch }, data));
  }
  for (const patch of [{ status: 'live' }, { away_team: { ...game.away_team, id: 't_wrong' } },
    { home_team: { ...game.home_team, name: 'FC Barcelona' } }, { id: 'm_../' }]) {
    assert.throws(() => passingFixture(row, { ...data, matches: [{ ...game, ...patch }] }));
  }
  assert.throws(() => passingFixture(row, { ...data, matches: [game, game] }));
  assert.throws(() => passingFixture(row, { ...data, matches: [game, { ...game, date: '2025-10-02' }] }));
});

test('Uruguay–Spain: only the reviewed neutral match can roll over to June 27 UTC', () => {
  const spain = { ...row, id: 309, date: '2026-06-26', team: 'Spain', opponent: 'Uruguay',
    competition: 'FIFA World Cup', location: 'Neutral', result_score: '1-0' };
  const match = { ...game, id: 'm_3bo3cr', date: '2026-06-27', score_home: 0, score_away: 1,
    home_team: { id: 't_3ZJD1c', name: 'Uruguay' }, away_team: { id: 't_486gYN', name: 'Spain' } };
  const cup = { league: { id: 'l_1XLtP0', season: '2026' }, matches: [match] };
  assert.equal(passingFixture(spain, cup).id, match.id);
  assert.throws(() => passingFixture({ ...spain, id: 310 }, cup));
  assert.throws(() => passingFixture(spain, { ...cup, matches: [{ ...match, id: 'm_another' }] }));
});

test('stoppage minutes and recorded zeroes are valid; missing, ambiguous or mismatched counts are not', () => {
  const fixture = passingFixture(row, data);
  assert.deepEqual(passingLine(fixture, stats), values);
  for (const patch of [{ player: { ...player.player, id: 'wrong' } }, { player: { ...player.player, name: 'Other' } },
    { team_id: 't_wrong' }, { passing: {} }, { carrying: { progressive_carries: -1 } },
    { passing: { progressive_passes: 2.2 } }, { minutes_played: 0 }]) {
    assert.throws(() => passingLine(fixture, { ...stats, players: [{ ...player, ...patch }] }));
  }
  assert.throws(() => passingLine(fixture, { ...stats, players: [player, player] }));
  assert.throws(() => passingLine(fixture, { ...stats, players: [player, { ...player, player: { ...player.player, id: 'p_wrong' } }] }));
  assert.throws(() => passingLine(fixture, { ...stats, match_id: 'm_other' }));
});

test('dry run, conditional writes, public readback and no further provider calls on rerun', async t => {
  const original = process.env;
  process.env = { ...original, NEXT_PUBLIC_SUPABASE_URL: 'https://fixture-test.supabase.co',
    NEXT_PUBLIC_SUPABASE_ANON_KEY: 'public', SUPABASE_SERVICE_ROLE_KEY: 'service' };
  t.after(() => { process.env = original; });
  let writes = 0, requests = 0, checks = 0;
  t.mock.method(globalThis, 'fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    const url = new URL(request.url);
    if (url.hostname === 'api.pitchapi.dev') {
      requests++;
      if (url.pathname === '/v1/leagues/l_0bfbkO/matches') {
        assert.equal(url.searchParams.get('season'), data.league.season);
        return Response.json({ data });
      }
      assert.equal(url.pathname, '/v1/matches/m_test/advanced/players');
      return Response.json({ data: stats });
    }
    assert.equal(url.pathname, '/rest/v1/yamal_matches');
    if (request.method === 'PATCH') {
      assert.equal(request.headers.get('apikey'), 'service');
      assert.deepEqual(await request.json(), values);
      for (const [field, value] of Object.entries(row)) assert.equal(url.searchParams.get(field), 'eq.' + value);
      for (const key of Object.keys(values)) assert.equal(url.searchParams.get(key), 'is.null');
      writes++;
      return Response.json({ id: row.id });
    }
    assert.equal(request.headers.get('apikey'), 'public');
    if (url.searchParams.has('id')) {
      checks++;
      return Response.json([{ id: row.id, ...values }]);
    }
    for (const key of Object.keys(values)) assert.equal(url.searchParams.get(key), 'is.null');
    return Response.json(writes ? [] : [row], { headers: { 'content-range': writes ? '*/0' : '0-0/1' } });
  });
  const dry = await syncPassing('test', { write: false });
  assert.deepEqual(dry, { missing: 1, proposed: [{ id: row.id, ...values }], applied: 0 });
  assert.equal(writes, 0);
  assert.equal((await syncPassing('test', { write: true })).applied, 1);
  assert.deepEqual(await syncPassing('test', { write: true }), { missing: 0, proposed: [], applied: 0 });
  assert.deepEqual([writes, requests, checks], [1, 4, 1]);
});
