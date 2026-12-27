import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gzipSync, gunzipSync } from 'node:zlib';
import { fingerprint, rowFingerprint } from '../cloudflare/page-revisions.mjs';
import { handle } from '../cloudflare/public-cache.mjs';

const row = { id: 158, goals: 1, tackles: 2 };
const detail = '/matches/158';
const translated = '/es/partidos/158';
const report = '/big-games';
const origin = 'https://www.yamalverse.com';

async function setup() {
  const state = { now: 0, rows: [row], queries: [], assets: [], live: [], cache: new Map() };
  const pages = {
    now: () => state.now * 1000,
    manifest: {
      paths: { [detail]: '158', [translated]: '158', [report]: 'archive', '/passing': 'archive', '/movement': 'build' },
      revisions: { 158: await rowFingerprint(row), archive: await fingerprint(await Response.json([row]).arrayBuffer()) },
      headers: { 'X-Content-Type-Options': 'nosniff' },
    },
    settings: { NEXT_PUBLIC_SUPABASE_URL: 'https://public.invalid', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon' },
    request(url, options) {
      state.queries.push({ url, options });
      return state.originResponse?.() ?? Response.json(state.rows);
    },
  };
  const cache = {
    match(key) {
      const hit = state.cache.get(key.url);
      if (hit && state.now < hit.expires) {
        return new Response(hit.value, { headers: { 'x-yv-checked': hit.checked } });
      }
    },
    async put(key, res) {
      const ttl = Number(res.headers.get('cache-control').match(/\bmax-age=(\d+)/)?.[1]);
      state.cache.set(key.url, { expires: state.now + ttl, value: await res.text(), checked: res.headers.get('x-yv-checked') });
    },
  };
  const env = { ASSETS: { fetch(req) {
    const path = new URL(req.url).pathname;
    state.assets.push(path);
    return state.assetResponse?.() ?? new Response(req.method === 'HEAD' ? null : gzipSync('<main>' + path + '</main>'),
      { headers: { 'content-type': 'application/gzip' } });
  } } };
  const app = { fetch(req) {
    state.live.push(req);
    return new Response('Next', { headers: { 'Cache-Control': 'private, no-store' } });
  } };
  state.get = async (path, init, release = 'one') => {
    const tasks = [];
    const response = await handle(new Request(origin + path, init), env, { waitUntil: task => tasks.push(task) },
      app, {}, release, cache, pages);
    await Promise.all(tasks);
    return response;
  };
  return state;
}

test('localized match pages share only a five-minute digest per release', async () => {
  const s = await setup();
  const response = await s.get(detail);
  assert.equal(response.headers.get('x-yv-page'), 'prebuilt');
  assert.match(response.headers.get('content-type'), /^text\/html/);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.match(response.headers.get('cache-control'), /must-revalidate/);
  assert.equal(await response.text(), '<main>/_yv-pages/matches/158.html.gz</main>');
  assert.equal(s.queries[0].url.searchParams.get('id'), 'eq.158');
  assert.deepEqual([...s.cache.values()], [{ expires: 300, checked: '0', value: await rowFingerprint(row) }]);
  s.now = 299;
  const es = await s.get(translated);
  assert.equal(await es.text(), '<main>/_yv-pages/es/partidos/158.html.gz</main>');
  assert.equal(s.queries.length, 1);
  s.now = 300;
  assert.equal((await s.get(detail, { method: 'HEAD' })).body, null);
  assert.equal(s.queries.length, 2);
  await s.get(translated, {}, 'two');
  assert.equal(s.queries.length, 3);
  assert.equal(s.live.length, 0);
});

test('a goal or non-preview field correction invalidates every language, including after expiry', async () => {
  for (const edit of [{ goals: 2 }, { tackles: 3 }]) {
    const s = await setup();
    await s.get(detail);
    s.now = 301;
    s.rows = [{ ...row, ...edit }];
    for (const path of [translated, detail]) assert.equal(await (await s.get(path)).text(), 'Next');
    assert.equal(s.queries.length, 2);
    assert.equal(s.assets.length, 1);
    assert.equal(s.live.length, 2);
  }
});

test('new games invalidate all aggregate reports without invalidating unrelated build-only content', async () => {
  const s = await setup();
  assert.equal((await s.get(report)).headers.get('x-yv-page'), 'prebuilt');
  assert.equal(s.queries[0].url.searchParams.get('order'), 'id.desc');
  assert.equal(s.queries[0].url.searchParams.has('id'), false);
  s.rows = [{ ...row, id: 159 }, row];
  s.now = 300;
  for (const path of ['/passing', report]) assert.equal(await (await s.get(path)).text(), 'Next');
  assert.equal((await s.get('/movement')).headers.get('x-yv-page'), 'prebuilt');
  assert.equal(s.queries.length, 2);
  assert.equal(s.assets.length, 2);
});

test('a verified archive covers matches and reports only until its original deadline', async () => {
  const s = await setup();
  await s.get(report);
  s.now = 299;
  for (const path of [detail, translated, '/passing']) {
    assert.equal((await s.get(path)).headers.get('x-yv-page'), 'prebuilt');
  }
  assert.equal(s.queries.length, 1);
  assert.equal(s.cache.size, 1);
  s.rows = [{ ...row, tackles: 3 }];
  s.now = 300;
  assert.equal(await (await s.get(translated)).text(), 'Next');
  assert.equal(s.queries.length, 2);
});

test('a release boundary or an old edge hit cannot extend an archive check', async () => {
  const s = await setup();
  await s.get(report);
  s.now = 299;
  await s.get(report, {}, 'new');
  assert.equal(s.queries.length, 2);
  await s.get(report);
  assert.equal(s.queries.length, 2);
  s.rows = [];
  s.now = 300;
  assert.equal(await (await s.get(detail)).text(), 'Next');
  assert.equal(s.queries.length, 3);
});

test('a changed archive bypasses stale individual digests even if their edge TTL is active', async () => {
  const s = await setup();
  await s.get(detail);
  s.now = 1;
  s.rows = [{ ...row, goals: 2 }];
  assert.equal(await (await s.get(report)).text(), 'Next');
  s.now = 2;
  assert.equal(await (await s.get(translated)).text(), 'Next');
  assert.equal(s.queries.length, 3);
  assert.equal(s.assets.length, 1);
});

test('late responses cannot reverse a newer archive mismatch', async () => {
  const s = await setup();
  const start = Promise.withResolvers();
  const finish = Promise.withResolvers();
  s.originResponse = () => {
    start.resolve();
    return finish.promise;
  };
  const late = s.get(report);
  await start.promise;
  s.now = 2;
  s.originResponse = undefined;
  s.rows = [];
  assert.equal(await (await s.get(report)).text(), 'Next');
  finish.resolve(Response.json([row]));
  assert.equal(await (await late).text(), 'Next');
  assert.equal(await (await s.get(translated)).text(), 'Next');
  assert.equal(s.assets.length, 0);
});

test('deleted or mismatched matches and untrusted verification responses only reach Next', async () => {
  for (const result of [
    () => Response.json([]), () => Response.json([row, row]), () => Response.json([{ ...row, id: 159 }]),
    () => new Response('{', { headers: { 'content-type': 'application/json' } }),
    () => new Response(JSON.stringify([row])), () => Response.json([row], { status: 503 }),
    () => Response.redirect('https://other.invalid/'), () => { throw Error('offline'); },
  ]) {
    const s = await setup();
    s.originResponse = result;
    assert.equal(await (await s.get(detail)).text(), 'Next');
    assert.equal(s.queries.length, 1);
    assert.equal(s.queries[0].options.redirect, 'manual');
    assert.equal(s.live.length, 1);
    assert.equal(s.assets.length, 0);
    assert.equal(s.cache.size, 0);
  }
});

test('filtered, unknown, private, RSC and non-document requests never query Supabase', async () => {
  const s = await setup();
  for (const name of ['cookie', 'authorization', 'range', 'rsc', 'next-router-prefetch', 'next-action',
    'next-router-state-tree', 'next-router-segment-prefetch', 'next-url', 'x-middleware-prefetch']) {
    assert.equal(await (await s.get(detail, { headers: { [name]: '1' } })).text(), 'Next');
  }
  await s.get(detail, { headers: { accept: 'text/x-component' } });
  await s.get(report, { method: 'POST' });
  for (const path of ['/matches/159', '/matches/0158', '/big-games?top=10', '/api/studio/workspace', '/studio']) {
    assert.equal(await (await s.get(path)).text(), 'Next');
  }
  assert.equal(s.queries.length, 0);
  assert.equal(s.assets.length, 0);
  assert.equal(s.cache.size, 0);
});

test('raw archive assets and cache entries cannot be requested directly', async () => {
  const s = await setup();
  for (const path of ['/_yv-pages/matches/158.html.gz', '/_yv-cache/one/revision/158']) {
    const res = await s.get(path);
    assert.equal(res.status, 404);
    assert.equal(res.headers.get('cache-control'), 'no-store');
  }
  assert.equal(s.live.length + s.assets.length + s.queries.length, 0);
});

test('gzip passes through only if accepted, otherwise the HTML is decoded exactly once', async () => {
  const s = await setup();
  for (const [encoding, gzip] of [['br, gzip', true], ['gzip;q=0.75', true], ['gzip;q=0', false], ['identity', false]]) {
    const res = await s.get(detail, { headers: { 'accept-encoding': encoding } });
    assert.match(res.headers.get('vary'), /Accept-Encoding/i);
    assert.equal(res.headers.get('content-encoding'), gzip ? 'gzip' : null);
    const html = gzip ? gunzipSync(await res.arrayBuffer()).toString() : await res.text();
    assert.equal(html, '<main>/_yv-pages/matches/158.html.gz</main>');
  }
  assert.equal(s.queries.length, 1);
});

test('missing, redirected and incorrectly typed assets fall back to Next', async () => {
  const s = await setup();
  for (const result of [
    () => new Response(null, { status: 404 }), () => Response.redirect('https://other.invalid/'),
    () => new Response('<html>wrong page</html>', { headers: { 'content-type': 'text/html' } }),
  ]) {
    s.assetResponse = result;
    const response = await s.get(detail);
    assert.equal(response.headers.has('x-yv-page'), false);
    assert.equal(await response.text(), 'Next');
  }
  assert.equal(s.queries.length, 1);
  assert.equal(s.assets.length, 3);
});
