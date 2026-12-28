import assert from 'node:assert/strict';
import test from 'node:test';
import { fingerprint, rowFingerprint } from '../cloudflare/page-revisions.mjs';
import { handle } from '../cloudflare/public-cache.mjs';

const version = 'fedcba9876543210';
const origin = 'https://staging.invalid';
const match = { id: 158, goals: 1 };
const preview = '/cards/match/158/en-preview.png';
const passing = '/passing/chart?locale=pt';
const movement = '/movement/chart?locale=es&format=square';
const evolution = '/shooting/evolution/chart?from=2024-25&to=2025-26&locale=fr';
const foulMap = '/fouls-drawn/map/chart?locale=ca&card=red';
const canonical = path => path + '&v=' + version;
const charts = Object.fromEntries([passing, movement, evolution, foulMap].map((p, i) => [canonical(p), '/chart-archive/' + i + '.png']));

async function fixture() {
  const state = { assets: [], queries: [], time: 0, rows: [match] };
  const pages = {
    manifest: {
      cards: { 158: version },
      paths: { '/movement': 'build', '/passing': 'archive', '/shooting/evolution': 'archive', '/fouls-drawn': 'archive' },
      revisions: { 158: await rowFingerprint(match), archive: await fingerprint(await Response.json([match]).arrayBuffer()) },
    },
    settings: { NEXT_PUBLIC_SUPABASE_URL: 'https://public.invalid', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon' },
    now: () => state.time,
    request(url) {
      state.queries.push(url.searchParams.get('id'));
      return state.source?.() ?? Response.json(state.rows);
    },
  };
  const entries = new Map();
  const cache = {
    match: key => entries.get(key.url)?.clone(),
    put: async (key, value) => { entries.set(key.url, value); },
  };
  const app = { fetch: () => new Response('live') };
  const env = { ASSETS: { fetch(req) {
    state.assets.push(new URL(req.url).pathname);
    return state.image?.() ?? new Response(req.method === 'HEAD' ? null : 'image', { headers: {
      'content-type': 'image/png', 'cache-control': 'public, max-age=2592000, immutable',
    } });
  } } };
  state.read = async (path, init) => {
    const tasks = [];
    const response = await handle(new Request(origin + path, init), env, { waitUntil: task => tasks.push(task) },
      app, charts, 'release', cache, pages);
    await Promise.all(tasks);
    return response;
  };
  return state;
}

test('legacy previews share a checked match revision, not the immutable asset cache policy', async () => {
  const s = await fixture();
  for (const locale of ['en', 'es', 'fr', 'pt', 'ca']) {
    const name = locale + '-preview.png';
    const response = await s.read('/cards/match/158/' + name);
    assert.equal(response.headers.get('x-yv-graphic'), 'prebuilt');
    assert.equal(response.headers.get('cache-control'), 'public, max-age=60, s-maxage=300, stale-while-revalidate=60');
    assert.equal(await response.text(), 'image');
    assert.equal(s.assets.at(-1), '/card-archive/158/' + version + '/' + name);
  }
  assert.equal((await s.read(preview, { method: 'HEAD' })).body, null);
  assert.deepEqual(s.queries, ['eq.158']);
  s.rows = [{ ...match, goals: 2 }];
  s.time = 300000;
  assert.equal(await (await s.read(preview)).text(), 'live');
  assert.equal(s.assets.length, 6);
});

test('exact chart aliases select canonical assets without rendering or unnecessary reads', async () => {
  const s = await fixture();
  for (const path of [movement, passing, evolution, foulMap]) {
    const redirect = await s.read(path);
    assert.equal(redirect.status, 307);
    assert.equal(redirect.headers.get('location'), canonical(path));
    assert.equal(redirect.headers.get('cache-control'), 'public, max-age=60, s-maxage=300');
    assert.equal(redirect.headers.get('x-yv-graphic'), 'prebuilt');
    assert.equal(redirect.body, null);
    assert.equal(await (await s.read(canonical(path))).text(), 'image');
    assert.equal(s.assets.at(-1), charts[canonical(path)]);
    assert.equal(s.queries.length, path === movement ? 0 : 1);
  }
  assert.equal(await (await s.read(preview)).text(), 'image');
  assert.deepEqual(s.queries, [null]);
  s.rows = [{ id: 159 }, match];
  s.time = 300000;
  assert.equal(await (await s.read(passing)).text(), 'live');
  assert.equal(await (await s.read(foulMap)).text(), 'live');
  assert.equal(await (await s.read(canonical(foulMap))).text(), 'image');
  assert.equal(await (await s.read(canonical(passing))).text(), 'image');
});

test('custom, filtered, malformed, and unknown image requests reach Next unchanged', async () => {
  const s = await fixture();
  for (const path of [preview + '?style=dark', preview.replace('en-', 'de-'), preview.replace('158', '0158'),
    preview.replace('158', '159'), preview.replace('preview', 'portrait'), passing + '&team=club', passing + '&v=',
    passing + '&locale=pt', canonical(passing) + '&a=1', movement.replace('es', '%65s'), '/studio/chart?locale=en']) {
    assert.equal(await (await s.read(path)).text(), 'live', path);
  }
  for (const init of [{ method: 'POST' }, { headers: { authorization: 'Bearer private' } },
    { headers: { cookie: 'session=value' } }, { headers: { range: 'bytes=0-1' } }]) {
    assert.equal(await (await s.read(preview, init)).text(), 'live');
  }
  assert.deepEqual(s.assets, []);
  assert.deepEqual(s.queries, []);
});

test('unverified revisions and missing or invalid graphics fall back to live rendering', async () => {
  const s = await fixture();
  s.source = () => new Response(null, { status: 503 });
  for (const path of [preview, passing]) assert.equal(await (await s.read(path)).text(), 'live');
  assert.deepEqual(s.assets, []);
  s.source = undefined;
  for (const image of [() => new Response(null, { status: 404 }), () => new Response('not an image'),
    () => new Response('image', { headers: { 'content-type': 'image/png', 'set-cookie': 'secret=bad' } }),
    () => { throw new Error('asset service unavailable'); }]) {
    s.image = image;
    for (const path of [preview, canonical(movement)]) assert.equal(await (await s.read(path)).text(), 'live');
  }
});
