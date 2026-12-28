import assert from 'node:assert/strict';
import test from 'node:test';
import { gzipSync } from 'node:zlib';
import { handle } from '../cloudflare/public-cache.mjs';
import { homeRevision } from '../src/app/lib/homeRevision.ts';
import { fingerprint } from '../cloudflare/page-revisions.mjs';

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
    async put(key, response) { state.writes++; entries.set(key.url, response); },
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
      if (path.endsWith('/ai_insights')) return Response.json([]);
      const id = path.match(/teams\/(83|164)\/schedule$/)?.[1];
      assert.ok(id);
      state.feeds++;
      return Response.json({ team: { id }, events: [] });
    },
  };
  state.resetIsolate = () => { options.manifest = structuredClone(manifest); };
  state.visit = async (path, headers = {}) => {
    const tasks = [];
    const res = await handle(new Request('https://public.invalid' + path, { headers }), env,
      { waitUntil: task => tasks.push(task) }, next, {}, 'phase14', cache, options);
    await Promise.all(tasks);
    return res.text();
  };
  return state;
}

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
