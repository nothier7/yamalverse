import assert from 'node:assert/strict';
import test from 'node:test';
import { checkAssets } from './check-cloudflare.mjs';

const origin = 'https://www.yamalverse.com';
const version = '0123456789abcdef';
const chart = '/movement/chart?locale=en';
const canonical = chart + '&v=' + version;
const file = '/chart-archive/sample.png';
const homes = ['/', '/es', '/ca', '/pt', '/fr'];
const png = Buffer.alloc(24);
png.writeUInt32BE(0x89504e47);
png.writeUInt32BE(1200, 16);
png.writeUInt32BE(630, 20);

async function run({ skip, stale, redirectTo = canonical, wrongCanonical } = {}) {
  const reads = new Set();
  const count = await checkAssets(async (url, { redirect, headers: sent }) => {
    assert.equal(url.origin, 'http://127.0.0.1:8787');
    assert.equal(redirect, 'manual');
    const path = url.pathname + url.search;
    reads.add(path);
    if (path === '/api/cron/post-match') return new Response(null, { status: 401 });
    if (path === '/api/studio/workspace') {
      return new Response(null, { status: 503, headers: { 'cache-control': 'private, no-store' } });
    }
    if (path.endsWith('&v=bad')) return new Response(null, { status: 400 });
    const headers = new Headers();
    if (url.pathname === '/studio') {
      if (url.search) return new Response('<canvas aria-label="Yamal vs Ronaldo"></canvas>');
      if (!sent && skip !== path) headers.set('x-yv-page', 'prebuilt');
      return new Response('<link rel="canonical" href="' + origin + '/studio"/>' +
        '<main data-yv-studio="public"><section id="race-preview"></section></main>', { headers });
    }
    if (path === chart || path === canonical || path.endsWith('.png')) {
      if (path !== skip && !path.startsWith('/card-archive/')) headers.set('x-yv-graphic', 'prebuilt');
      if (path === chart) {
        headers.set('location', redirectTo);
        return new Response(null, { status: 307, headers });
      }
      headers.set('content-type', 'image/png');
      return new Response(path === stale ? Buffer.concat([png, png]) : png, { headers });
    }
    if (homes.includes(path) && path !== skip) headers.set('x-yv-page', 'prebuilt');
    const href = origin + (path === wrongCanonical ? '/wrong' : path);
    return new Response('<link rel="canonical" href="' + href + '"/><meta property="og:image" content="' +
      origin + '/card-archive/158/' + version + '/en-preview.png"/>', { headers });
  }, async path => {
    if (path === '.next/cache/card-archive.json') return JSON.stringify({ 158: version });
    if (path === '.open-next/charts.json') return JSON.stringify({ [canonical]: file });
    assert.equal(path, '.open-next/assets' + file);
    return png;
  });
  assert.equal(count, 1);
  for (const path of homes) assert.ok(reads.has(path), path);
  for (const lang of ['en', 'es', 'ca', 'pt', 'fr']) {
    assert.ok(reads.has('/cards/match/158/' + lang + '-preview.png'), lang);
  }
}

test('all five homepages require the Worker path and production canonical', async () => {
  await run();
  await assert.rejects(run({ skip: '/studio' }), /Studio selection/);
  for (const skip of homes) await assert.rejects(run({ skip }), /homepage selection/);
  await assert.rejects(run({ wrongCanonical: '/pt' }), /canonical: \/pt/);
});

test('legacy previews require prebuilt bytes matching their localized archive', async () => {
  const preview = '/cards/match/158/ca-preview.png';
  await assert.rejects(run({ skip: preview }), /preview selection/);
  await assert.rejects(run({ stale: preview }), /Changed preview/);
});

test('chart redirects require the exact local version, locale and prebuilt response', async () => {
  await assert.rejects(run({ skip: chart }), /redirect selection/);
  await assert.rejects(run({ stale: canonical }), /Changed poster/);
  for (const redirectTo of [origin + canonical, canonical.replace('=en', '=es'), canonical + '0']) {
    await assert.rejects(run({ redirectTo }), /Chart redirect/);
  }
});
