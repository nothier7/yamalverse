import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { matchPreviewPath } from './verify-seo-images.mjs';
import { checkStaticPages } from './check-static-pages.mjs';

// Exercise the actual Worker on loopback only. Do not send credentials or
// follow canonical redirects out to production.
const origin = 'http://127.0.0.1:8787';
const production = 'https://www.yamalverse.com';
async function get(path, status = 200) {
  const url = new URL(path, origin);
  assert.equal(url.origin, origin);
  const res = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(20000) });
  assert.equal(res.status, status, path + ' HTTP ' + res.status);
  return res;
}
async function page(path) {
  const response = await get(path);
  const html = await response.text();
  const canonical = html.match(/rel="canonical" href="([^"]+)"/)?.[1];
  assert.ok(canonical, 'Missing canonical: ' + path);
  assert.equal(new URL(canonical).href, new URL(path, production).href, 'canonical: ' + path);
  assert.ok(!html.includes('/_vercel/insights/script.js'));
  return html;
}
async function png(res, height) {
  assert.equal(res.headers.get('content-type'), 'image/png');
  const data = Buffer.from(await res.arrayBuffer());
  assert.equal(data.readUInt32BE(0), 0x89504e47);
  assert.equal(data.readUInt32BE(16), 1200);
  assert.equal(data.readUInt32BE(20), height);
  return data;
}

for (const path of ['/', '/es', '/ca', '/pt', '/fr', '/big-games', '/studio']) await page(path);
const archived = JSON.parse(await readFile('.next/cache/card-archive.json', 'utf8'));
const ids = Object.keys(archived);
assert.ok(ids.length);
for (const id of new Set([ids[0], ids.at(-1)])) {
  const html = await page('/matches/' + id);
  const image = html.match(/property="og:image" content="([^"]+)"/)?.[1];
  assert.ok(image, 'Missing match image');
  const path = matchPreviewPath(image, production, id, 'en');
  assert.equal(path, '/card-archive/' + id + '/' + archived[id] + '/en-preview.png');
  await png(await get(path), 630);
  await png(await get('/cards/match/' + id + '/en-preview.png'), 630);
}
const charts = JSON.parse(await readFile('.open-next/charts.json', 'utf8'));
for (const [path, file] of Object.entries(charts)) {
  const response = await get(path);
  assert.equal(response.headers.get('x-yv-graphic'), 'prebuilt', path);
  const square = path.includes('format=square');
  if (square) assert.equal(response.headers.get('x-robots-tag'), 'noindex');
  const data = await png(response, square ? 1200 : 630);
  assert.ok(data.equals(await readFile('.open-next/assets' + file)), 'Changed poster: ' + path);
}
const movement = await get('/movement/chart?locale=en', 307);
const location = new URL(movement.headers.get('location'), origin);
assert.ok(charts[location.pathname + location.search], 'Legacy link did not select the current poster');
await get('/movement/chart?locale=en&v=bad', 400);
const disabled = await get('/api/studio/workspace', 503);
assert.match(disabled.headers.get('cache-control'), /private, no-store/);
await get('/api/cron/post-match', 401);
await checkStaticPages();
console.log('Local Worker: five homepages, Big Games, Studio, archive, live images,',
  Object.keys(charts).length, 'prebuilt charts and private route guards passed.');
