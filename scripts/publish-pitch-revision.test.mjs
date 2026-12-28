import assert from 'node:assert/strict';
import test from 'node:test';
import { leagues } from '../src/app/lib/pitchClient.ts';
import { yamalId } from '../src/app/lib/topRight.ts';
import { exportPitch } from './prepare-pitch.mjs';
import { publishPitchRevision } from './publish-pitch-revision.mjs';
import { checkScheduledRefresh, runScheduledRefresh } from './refresh-scheduled.mjs';

function setup(t) {
  const original = process.env;
  process.env = {
    GITHUB_ACTIONS: 'true', GITHUB_REF: 'refs/heads/main', RUN_REFRESH_JOBS_IN_ACTIONS: 'true',
    PUBLISH_PITCH_REVISION: 'true', NEXT_PUBLIC_SUPABASE_URL: 'https://test.supabase.co',
    NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon', SUPABASE_SERVICE_ROLE_KEY: 'service',
    CRON_SECRET: 'cron', PITCHAPI_KEY: 'pk_live_1234567890123456',
  };
  t.after(() => { process.env = original; });
  t.mock.method(console, 'info', () => {});
}

function publication(season, correction = 0) {
  const names = Object.values(leagues);
  const players = Array.from({ length: 500 }, (_, i) => ({
    id: i === 1 ? yamalId : 'p_' + i, name: 'Player ' + i, team: 'Team', league: names[i % names.length],
    seconds: 27000, attacking: true, dribbles: 3, created: 1, shots: 4, goals: 1, assists: 0, carries: 5, passes: 4,
  }));
  const all = { season, cutoff: season + '-12-01', matches: 500, exclusions: 0, players };
  const liga = { ...all, matches: 100, players: players.filter(p => p.league === 'La Liga').map(p => ({ ...p })) };
  if (season === '2026') liga.players[0].created += correction;
  return { all, liga, archive: 'private fixture' };
}

test('service writes only the chart proof and anonymous readback verifies same-count A → B → A', async t => {
  setup(t);
  const writes = [], requests = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const request = new Request(url, init);
    const endpoint = new URL(request.url);
    assert.equal(endpoint.origin + endpoint.pathname, 'https://test.supabase.co/rest/v1/yamal_pitch_revision');
    assert.equal(endpoint.searchParams.get('select'), 'singleton,digest,checked');
    requests.push([request.method, request.headers.get('apikey')]);
    if (request.method === 'GET' && request.headers.get('apikey') === 'service') {
      return Response.json(writes.slice(-1));
    }
    if (request.method !== 'GET') {
      if (writes.length) {
        assert.equal(request.method, 'PATCH');
        assert.equal(endpoint.searchParams.get('checked'), 'eq.' + writes.at(-1).checked);
        assert.equal(endpoint.searchParams.get('digest'), 'eq.' + writes.at(-1).digest);
      } else assert.equal(request.method, 'POST');
      writes.push(await request.json());
    }
    return Response.json(writes.at(-1));
  });
  for (const [index, correction] of [0, 1, 0].entries()) {
    const checked = Date.UTC(2026, 11, 28) + index;
    const read = season => publication(season, correction);
    await publishPitchRevision(read, () => checked);
    const { digest } = await exportPitch(read);
    assert.deepEqual(writes[index], { singleton: true, digest, checked });
  }
  assert.notEqual(writes[0].digest, writes[1].digest);
  assert.equal(writes[0].digest, writes[2].digest);
  assert.deepEqual(requests, ['POST','PATCH','PATCH'].flatMap(method =>
    [['GET', 'service'], [method, 'service'], ['GET', 'anon']]));
});

test('unverified exports, rejected writes and mismatched public readbacks fail without provider data', async t => {
  setup(t);
  const request = t.mock.method(globalThis, 'fetch', async (url, init) =>
    new Request(url, init).method === 'GET' ? Response.json([]) : Response.json({ message: 'private' }, { status: 403 }));
  const failure = { message: 'Top Right revision publication or public verification failed.' };
  await assert.rejects(publishPitchRevision(() => ({ all: 'private' })), failure);
  assert.equal(request.mock.callCount(), 1);
  await assert.rejects(publishPitchRevision(publication), failure);
  assert.equal(request.mock.callCount(), 3);
  request.mock.mockImplementation(async (url, init) => {
    const req = new Request(url, init);
    if (req.method === 'GET' && req.headers.get('apikey') === 'service') return Response.json([]);
    return Response.json(req.method === 'POST' ? await req.json() : { digest: 'private' });
  });
  await assert.rejects(publishPitchRevision(publication), failure);
  assert.equal(request.mock.callCount(), 6);
});

test('a publication starting during export cannot be overwritten by an earlier reader', async t => {
  setup(t);
  const now = Date.now();
  const previous = { singleton: true, checked: now - 1000, digest: '1'.repeat(64) };
  const inFlight = { singleton: true, checked: now, digest: '0'.repeat(64) };
  let revision = previous;
  const methods = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const req = new Request(url, init);
    const query = new URL(req.url).searchParams;
    methods.push(req.method);
    if (req.method === 'GET') return Response.json([revision]);
    if (query.get('checked') !== 'eq.' + revision.checked) {
      return Response.json({ message: 'Conflict' }, { status: 406 });
    }
    revision = await req.json();
    return Response.json(revision);
  });
  await assert.rejects(publishPitchRevision(season => {
    revision = inFlight;
    return publication(season);
  }), /revision publication/);
  assert.deepEqual(methods, ['GET', 'PATCH']);
  assert.equal(revision, inFlight);
  const read = t.mock.fn(publication);
  await assert.rejects(publishPitchRevision(read), /revision publication/);
  await assert.rejects(publishPitchRevision(read, () => now + 300_001), /revision publication/);
  assert.equal(read.mock.callCount(), 0);
});

test('only an opted-in completed Top Right job can attest, before revalidation', async t => {
  setup(t);
  const events = [];
  t.mock.method(globalThis, 'fetch', async url => {
    const phase = url.searchParams.get('phase');
    events.push(phase);
    return Response.json({ ok: true, target: 'top-right', revalidated: phase === 'publish' });
  });
  const jobs = {
    refresh: async () => { events.push('refresh'); return { remaining: 0 }; },
    sync: async () => { events.push('sync'); return {}; },
    publishRevision: async () => { events.push('proof'); },
  };
  await checkScheduledRefresh('top-right');
  assert.deepEqual(events.splice(0), ['check']);
  for (const flag of ['', 'false', 'TRUE', '1']) {
    process.env.PUBLISH_PITCH_REVISION = flag;
    await runScheduledRefresh('top-right', jobs);
    assert.deepEqual(events.splice(0), ['check', 'refresh', 'sync', 'publish']);
  }
  process.env.PUBLISH_PITCH_REVISION = 'true';
  await runScheduledRefresh('top-right', jobs);
  assert.deepEqual(events.splice(0), ['check', 'refresh', 'sync', 'proof', 'publish']);
  await assert.rejects(runScheduledRefresh('top-right', { ...jobs, publishRevision: async () => {
    throw Error('private failure');
  } }), { message: 'Top Right data saved; revision not verified. Cache refresh withheld.' });
  assert.deepEqual(events, ['check', 'refresh', 'sync']);
});
