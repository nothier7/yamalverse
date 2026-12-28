import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gzipSync } from 'node:zlib';
import { handle } from '../cloudflare/public-cache.mjs';
import { pitchPresets } from './pitch-pages.mjs';
import { yamalId } from '../src/app/lib/topRight.ts';

const now = Date.UTC(2026, 11, 28);
const day = 86_400_000;
const original = 'a'.repeat(64);
const corrected = 'b'.repeat(64);
const marker = '67d8b63d-01c0-496f-8da8-50b3e51f0001';
const report = '/top-right-lamine';
const editor = '/studio?graphic=top-right';
const publish = '/api/cron/revalidate?target=top-right&phase=publish';
const auth = { method: 'POST', headers: { authorization: 'Bearer test' } };

function scenario() {
  const manifest = {
    paths: { '/studio': 'archive' }, pitchDigest: original, archiveMarker: marker,
    revisions: { archive: 'unchanged' }, flight: { [report]: {} },
  };
  const snapshot = { cutoff: '2026-12-27', players: [{ id: yamalId, seconds: 1200 * 60 }] };
  const scopes = { all: snapshot, liga: snapshot };
  pitchPresets({ snapshots: { 2025: scopes, 2026: scopes } }, manifest);
  const s = {
    manifest, now, row: { digest: original, checked: now }, queries: [], assets: 0, entries: new Map(),
    env: { YV_ENVIRONMENT: 'production', ASSETS: { fetch(req) {
      s.assets++;
      s.now += s.assetDelay ?? 0;
      return new Response(gzipSync(new URL(req.url).pathname), { headers: { 'content-type': 'application/gzip' } });
    } } },
  };
  const pages = {
    manifest, now: () => s.now,
    settings: { NEXT_PUBLIC_SUPABASE_URL: 'https://demo.supabase.co', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'public' },
    request(url, options) {
      if (url.pathname === '/rest/v1/yamal_archive_revision') return Response.json([{ revision: marker }]);
      s.queries.push({ url, options });
      return s.reply ? s.reply() : Response.json([s.row]);
    },
  };
  // No automatic TTL: the proof must enforce the absolute deadline itself.
  const cache = {
    match: key => s.entries.get(key.url)?.clone(),
    async put(key, response) { s.entries.set(key.url, response); },
    delete: key => s.entries.delete(key.url),
  };
  const app = { fetch(req) {
    const denied = req.method === 'POST' && req.headers.get('authorization') !== 'Bearer test';
    return new Response('Next', { status: denied ? 401 : 200 });
  } };
  s.visit = async (path, init, build = 'one') => {
    const tasks = [];
    const response = await handle(new Request('https://www.yamalverse.com' + path, init),
      s.env, { waitUntil: task => tasks.push(task) }, app, {}, build, cache, pages);
    await Promise.all(tasks);
    s.headers = response.headers;
    return response.text();
  };
  return s;
}

test('one public digest verifies bare reports, locale presets, Flight and the editor per build', async () => {
  const s = scenario();
  const flight = { headers: { rsc: '1' } };
  for (const path of s.manifest.pitch.paths.filter(p => p !== '/studio')) {
    assert.equal(await s.visit(path), '/_yv-pages' + path + '.html.gz');
    assert.match(await s.visit(path + '?chart=radar&utm_source=statcard&utm_medium=share'), /radar/);
  }
  assert.match(await s.visit(report + '?_rsc=nav', flight), /\.rsc\.gz$/);
  assert.match(await s.visit(editor), /scatter/);
  assert.match(await s.visit(editor + '&chart=radar&locale=fr'), /radar/);
  assert.equal(s.queries.length, 1);
  const [{ url, options }] = s.queries;
  assert.equal(url.href, 'https://demo.supabase.co/rest/v1/yamal_pitch_revision?select=digest,checked&singleton=eq.true');
  assert.deepEqual(options.headers, { apikey: 'public', accept: 'application/json' });
  assert.equal(options.redirect, 'manual');
  assert.equal(options.cache, 'no-store');
  s.row.digest = corrected;
  assert.equal(await s.visit(report, {}, 'two'), 'Next');
  assert.equal(s.queries.length, 2);
  s.now += 300_000;
  const assets = s.assets;
  for (const path of [...s.manifest.pitch.paths.filter(p => p !== '/studio'), editor,
    editor + '&chart=radar', '/es' + report + '?season=2025']) assert.equal(await s.visit(path), 'Next');
  assert.equal(await s.visit(report + '?_rsc=nav', flight), 'Next');
  assert.equal(s.assets, assets);
  s.row.digest = original;
  assert.match(await s.visit(editor), /scatter/);
});

test('only a successful Top Right publication evicts the local proof, even on same-date corrections', async () => {
  const s = scenario();
  assert.match(await s.visit(report), /html/);
  s.row.digest = corrected;
  await s.visit(publish, { method: 'POST' });
  await s.visit(publish.replace('publish', 'check'), auth);
  await s.visit(publish.replace('top-right', 'home-insight'), auth);
  s.now += 299_999;
  assert.match(await s.visit(report), /html/);
  assert.equal(s.queries.length, 1);
  await s.visit(publish, auth);
  assert.equal(await s.visit(report), 'Next');
  assert.equal(s.queries.length, 2);
  assert.equal(s.entries.size, 0);
});

test('a check just before the 24-hour boundary cannot renew the export or outlive a slow asset', async () => {
  const s = scenario();
  s.row.checked -= day - 3000;
  assert.match(await s.visit(report), /html/);
  s.now += 2999;
  assert.match(await s.visit(report), /html/);
  s.assetDelay = 1;
  assert.equal(await s.visit(report), 'Next');
  assert.equal(await s.visit(report), 'Next');
  assert.equal(s.queries.length, 2);
});

test('unrelated or overlong cache entries cannot certify a corrected report', async () => {
  const s = scenario();
  assert.match(await s.visit(report), /html/);
  const [key] = s.entries.keys();
  s.row.digest = corrected;
  for (const [value, until] of [[corrected, now + 1000], [original, now + 300_001], [original, NaN]]) {
    s.entries.set(key, new Response(value, { headers: { 'x-yv-until': String(until) } }));
    assert.equal(await s.visit(report), 'Next');
  }
  assert.equal(s.queries.length, 4);
  assert.equal(await s.visit('/_yv-cache/one/revision/pitch'), '');
});

test('invalid, missing, ambiguous and unavailable revisions never authorize the built document', async () => {
  const s = scenario();
  const row = s.row;
  for (const reply of [
    () => Response.error(), () => new Response(null, { status: 404 }),
    () => new Response(JSON.stringify([row])), () => Response.json(null), () => Response.json([]),
    () => Response.json([row, row]), () => { throw Error('Timeout'); },
    ...[now + 1, now - day, now - 0.5, null, String(now)].map(checked => () => Response.json([{ ...row, checked }])),
  ]) {
    s.reply = reply;
    assert.equal(await s.visit(report), 'Next');
  }
  delete s.reply;
  for (const digest of [undefined, '', original.toUpperCase(), original.slice(1)]) {
    s.manifest.pitchDigest = s.row.digest = digest;
    assert.equal(await s.visit(report), 'Next');
  }
  assert.equal(s.assets, 0);
  assert.equal(s.entries.size, 0);
});

test('staging measures the same public lookup and expiry as production, with no private credentials', async () => {
  const s = scenario();
  s.env.YV_ENVIRONMENT = 'staging';
  assert.match(await s.visit(report), /html/);
  assert.equal(s.headers.get('x-yv-pitch-check'), 'live');
  assert.match(await s.visit(editor + '&chart=radar'), /radar/);
  assert.equal(s.headers.get('x-yv-pitch-check'), 'cache');
  assert.equal(s.queries.length, 1);
  assert.equal(s.queries[0].url.pathname, '/rest/v1/yamal_pitch_revision');
  assert.deepEqual(s.queries[0].options.headers, { apikey: 'public', accept: 'application/json' });
  s.now += 300_000;
  s.row.digest = corrected;
  assert.equal(await s.visit(report), 'Next');
  assert.equal(s.headers.has('x-yv-pitch-check'), false);
  assert.equal(s.queries.length, 2);
  s.row.digest = original;
  assert.match(await s.visit(editor), /scatter/);
  assert.equal(s.headers.get('x-yv-pitch-check'), 'live');
  s.env.YV_ENVIRONMENT = 'production';
  assert.match(await s.visit(report, {}, 'production'), /html/);
  assert.equal(s.headers.has('x-yv-pitch-check'), false);
});

test('previews, ordinary Studio, and private or unsupported selections avoid the production probe', async () => {
  const s = scenario();
  for (const mode of ['preview', undefined]) {
    s.env.YV_ENVIRONMENT = mode;
    assert.match(await s.visit(report), /html/);
  }
  s.env.YV_ENVIRONMENT = 'production';
  assert.match(await s.visit('/studio'), /html/);
  assert.equal(await s.visit(editor, { headers: { cookie: 'session=example' } }), 'Next');
  for (const path of [report + '?pair=progression', report + '?season=2025&season=2026',
    editor + '&graphic=network', editor + '&%67raphic=top-right', editor + '&pin=p_unknown']) {
    assert.equal(await s.visit(path), 'Next');
  }
  for (const flag of ['STUDIO_BILLING_ENABLED', 'STUDIO_PACK_DOWNLOADS_ENABLED']) {
    s.env[flag] = 'true';
    assert.equal(await s.visit(editor), 'Next');
    delete s.env[flag];
  }
  assert.equal(s.queries.length, 0);
});
