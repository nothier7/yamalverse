import assert from 'node:assert/strict';
import test from 'node:test';
import { gzipSync } from 'node:zlib';
import { handle } from '../cloudflare/public-cache.mjs';
import { homeRevision } from '../src/app/lib/homeRevision.ts';
import { fingerprint } from '../cloudflare/page-revisions.mjs';
import { refreshHome } from '../cloudflare/home.mjs';

const marker = '67d8b63d-01c0-496f-8da8-50b3e51f0001';
const locales = ['/', '/es', '/fr', '/pt', '/ca'];
const latest = '2027-01-01';
const env = { YV_ENVIRONMENT: 'staging', ASSETS: { fetch: req =>
  new Response(gzipSync(new URL(req.url).pathname), { headers: { 'content-type': 'application/gzip' } }) } };
const next = { fetch: () => new Response('Next', { headers: { 'cache-control': 'private, no-store' } }) };

async function scenario() {
  const state = { now: Date.parse('2027-01-03'), marker, reads: 0, writes: 0, checks: 0, feeds: 0, full: 0 };
  const entries = new Map();
  const revision = await homeRevision({ fixture: null, now: state.now, selection: 'unknown', partial: false }, latest);
  const manifest = {
    latest, paths: Object.fromEntries([...locales, '/passing'].map(path => [path, 'archive'])),
    homes: Object.fromEntries(locales.map(path => [path, revision])),
    archiveMarker: marker, revisions: { archive: await fingerprint(await Response.json([1]).arrayBuffer()) },
  };
  const cache = {
    match(key) { state.reads++; return entries.get(key.url)?.clone(); },
    async put(key, response) {
      state.writes++;
      if (state.failWrite) throw Error('Cache unavailable');
      entries.set(key.url, response);
    },
    delete: key => entries.delete(key.url),
  };
  const options = {
    manifest, now: () => state.now, requireLiveSchedule: true,
    settings: { NEXT_PUBLIC_SUPABASE_URL: 'https://public.invalid' },
    request(input) {
      const path = new URL(input).pathname;
      if (path.endsWith('/yamal_archive_revision')) {
        state.checks++;
        return Response.json([{ revision: state.marker }]);
      }
      if (path.endsWith('/yamal_matches')) {
        state.full++;
        return state.fail ? Response.error() : Response.json(state.changed ? [2] : [1]);
      }
      if (path.endsWith('/ai_insights')) return Response.json(state.insight ? [state.insight] : []);
      const id = path.match(/teams\/(83|164)\/schedule$/)?.[1];
      assert.ok(id);
      state.feeds++;
      return Response.json({ team: { id }, events: [] });
    },
  };
  state.resetIsolate = () => { options.manifest = structuredClone(manifest); };
  state.refresh = () => refreshHome({ ...options, cache,
    cacheKey: path => new Request('https://public.invalid/_yv-cache/phase14' + path) });
  state.visit = async (path, headers = {}) => {
    const tasks = [];
    const res = await handle(new Request('https://public.invalid' + path, { headers }), env,
      { waitUntil: task => tasks.push(task) }, next, {}, 'phase14', cache, options);
    await Promise.all(tasks);
    state.home = res.headers.get('x-yv-home-check');
    return res.text();
  };
  return state;
}

test('the timer bypasses a fresh proof and only reports success after the write', async () => {
  const s = await scenario();
  assert.equal(await s.refresh(), true);
  s.failWrite = true;
  await assert.rejects(s.refresh(), /Cache unavailable/);
  assert.deepEqual([s.reads, s.writes, s.feeds, s.checks], [0, 2, 4, 0]);
});

test('background work never grants or prolongs an archive check', async () => {
  const s = await scenario();
  assert.equal(await s.refresh(), true);
  assert.deepEqual([s.feeds, s.checks], [2, 0]);
  assert.equal(await s.visit('/'), '/_yv-pages/index.html.gz');
  assert.deepEqual([s.home, s.checks, s.feeds], ['background', 1, 2]);
  s.now += 240000;
  assert.equal(await s.refresh(), true);
  s.now += 60000;
  assert.equal(await s.visit('/'), '/_yv-pages/index.html.gz');
  assert.deepEqual([s.home, s.checks, s.feeds], ['background', 2, 4]);
  s.now += 240000;
  assert.equal(await s.visit('/'), '/_yv-pages/index.html.gz');
  assert.deepEqual([s.home, s.checks, s.feeds], ['live', 2, 6]);
});

test('background refreshes reuse verified archive markers across isolates, never past the original deadline', async () => {
  const s = await scenario();
  assert.equal(await s.refresh(), true);
  for (const [elapsed, checks] of [[0, 1], [1, 1], [239999, 1], [59999, 1], [1, 2], [1, 2]]) {
    s.now += elapsed;
    if (elapsed === 239999) assert.equal(await s.refresh(), true);
    s.resetIsolate();
    assert.equal(await s.visit('/'), '/_yv-pages/index.html.gz');
    assert.deepEqual([s.home, s.checks], ['background', checks]);
  }
});

test('a missed refresh checks a new insight and the archive before serving the next visitor', async () => {
  for (const mode of ['unchanged', 'corrected', 'insight']) {
    const s = await scenario();
    assert.equal(await s.refresh(), true);
    assert.equal(await s.visit('/'), '/_yv-pages/index.html.gz');
    s.now += 300000;
    s.resetIsolate();
    if (mode === 'corrected') {
      s.marker = marker.slice(0, -1) + '3';
      s.changed = true;
    }
    if (mode === 'insight') {
      s.insight = { generated_at: new Date(s.now).toISOString(), expires_at: new Date(s.now + 3600000).toISOString(), sources: [] };
    }
    const expected = mode === 'unchanged' ? '/_yv-pages/index.html.gz' : 'Next';
    assert.equal(await s.visit('/'), expected);
    assert.deepEqual([s.checks, s.feeds], [2, 4]);
    assert.equal(await s.visit('/'), expected);
    if (mode === 'unchanged') assert.equal(s.home, 'cache');
  }
});

test('a new insight, or archive correction after a refresh, disqualifies a stale homepage', async () => {
  const s = await scenario();
  s.insight = { generated_at: new Date(s.now).toISOString(), expires_at: new Date(s.now + 3600000).toISOString(), sources: [] };
  assert.equal(await s.refresh(), false);
  assert.equal(await s.visit('/'), 'Next');
  const corrected = await scenario();
  assert.equal(await corrected.refresh(), true);
  corrected.marker = marker.slice(0, -1) + '2';
  corrected.changed = true;
  assert.equal(await corrected.visit('/'), 'Next');
});

for (const path of locales) {
  test('one cache read/write cold, repeat survives isolate replacement: ' + path, async () => {
    const s = await scenario();
    const filename = '/_yv-pages' + (path === '/' ? '/index' : path) + '.html.gz';
    assert.equal(await s.visit(path), filename);
    assert.deepEqual([s.reads, s.writes, s.checks, s.feeds], [1, 1, 1, 2]);
    s.resetIsolate();
    s.now += 299999;
    assert.equal(await s.visit(path), filename);
    assert.deepEqual([s.reads, s.writes, s.checks, s.feeds], [2, 1, 1, 2]);
    s.now++;
    assert.equal(await s.visit(path), filename);
    assert.deepEqual([s.reads, s.writes, s.checks, s.feeds], [3, 2, 2, 4]);
    assert.equal(await s.visit(path, { cookie: 'private' }), 'Next');
    assert.equal(await s.visit(path, { authorization: 'private' }), 'Next');
    assert.equal(await s.visit(path + '?selection=private'), 'Next');
  });
}

test('changing language cannot renew the archive clock; mismatches and unavailable rows fall back', async () => {
  for (const mode of ['changed', 'fail']) {
    const s = await scenario();
    await s.visit('/');
    s.now += 299999;
    await s.visit('/es');
    s.resetIsolate();
    s.now++;
    s.marker = marker.slice(0, -1) + '2';
    s[mode] = true;
    assert.equal(await s.visit('/fr'), 'Next');
    assert.deepEqual([s.checks, s.full], [2, 1]);
    assert.equal(await s.visit('/pt'), 'Next');
    assert.equal(await s.visit('/passing'), 'Next');
  }
});

test('a newer correction from another route evicts both old language proofs', async () => {
  const s = await scenario();
  await s.visit('/');
  await s.visit('/ca');
  s.now += 1000;
  s.resetIsolate();
  s.marker = marker.slice(0, -1) + '2';
  s.changed = true;
  assert.equal(await s.visit('/passing'), 'Next');
  for (const path of ['/', '/es']) {
    s.resetIsolate();
    assert.equal(await s.visit(path), 'Next');
  }
});
