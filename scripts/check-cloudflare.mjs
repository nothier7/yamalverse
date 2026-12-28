import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { localizedPath, siteLanguages } from '../src/app/lib/siteLanguages.ts';
import { matchPreviewPath } from './verify-seo-images.mjs';
import { checkPreparedLinks, checkStaticPages } from './check-static-pages.mjs';
import { pitch, selectedResult, sharedGraphics, sharedHeaders, sharedLinks } from './compare-hosts.mjs';

// Exercise the actual Worker on loopback only. Do not send credentials or
// follow canonical redirects out to production.
const origin = 'http://127.0.0.1:8787';
const production = 'https://www.yamalverse.com';
export async function checkAssets(request = fetch, read = readFile) {
  async function get(path, status = 200, headers) {
    const url = new URL(path, origin);
    assert.equal(url.origin, origin);
    const res = await request(url, { redirect: 'manual', headers, signal: AbortSignal.timeout(20000) });
    assert.equal(res.status, status, path + ' HTTP ' + res.status);
    return res;
  }
  async function page(path, home = false) {
    const response = await get(path);
    if (home) {
      assert.equal(response.headers.get('x-yv-page'), 'prebuilt', path + ' homepage selection');
      assert.ok(!response.headers.has('x-yv-navigation'), path + ' returned Flight headers');
    }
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

  for (const lang of siteLanguages) await page(localizedPath('/', lang), true);
  await page('/big-games');
  const studio = await get('/studio');
  assert.equal(studio.headers.get('x-yv-page'), 'prebuilt', 'Public Studio selection');
  assert.ok(!studio.headers.has('set-cookie'));
  const editor = await studio.text();
  assert.match(editor, /<main\b[^>]* data-yv-studio="public"/);
  assert.match(editor, /rel="canonical" href="https:\/\/www\.yamalverse\.com\/studio"/);
  assert.ok(editor.includes('id="race-preview"'));
  for (const headers of [{ cookie: 'session=loopback' }, { authorization: 'Bearer loopback' }]) {
    const res = await get('/studio', 200, headers);
    assert.ok(!res.headers.has('x-yv-page'), 'Session request received the public snapshot');
    await res.body?.cancel();
  }
  for (const path of [...sharedLinks, pitch]) {
    const res = await get(path, 200, path === pitch ? undefined : sharedHeaders(path));
    assert.match(res.headers.get('content-type') ?? '', /^text\/html\b/);
    assert.ok(selectedResult(path, res.headers, await res.text()), 'Wrong shared selection: ' + path);
  }
  for (const path of sharedGraphics) {
    const preview = await get(path);
    assert.equal(preview.headers.get('x-yv-graphic'), 'prebuilt', 'Wrong graphic selection: ' + path);
    await png(preview, 630);
  }
  const archived = JSON.parse(await read('.next/cache/card-archive.json', 'utf8'));
  const ids = Object.keys(archived);
  assert.ok(ids.length);
  for (const id of new Set([ids[0], ids.at(-1)])) {
    const html = await page('/matches/' + id);
    const image = html.match(/property="og:image" content="([^"]+)"/)?.[1];
    assert.ok(image, 'Missing match image');
    const path = matchPreviewPath(image, production, id, 'en');
    assert.equal(path, '/card-archive/' + id + '/' + archived[id] + '/en-preview.png');
    for (const lang of siteLanguages) {
      const archivedPath = path.replace('/en-preview.png', '/' + lang + '-preview.png');
      const data = await png(await get(archivedPath), 630);
      const legacy = '/cards/match/' + id + '/' + lang + '-preview.png';
      const response = await get(legacy);
      assert.equal(response.headers.get('x-yv-graphic'), 'prebuilt', legacy + ' preview selection');
      assert.ok(data.equals(await png(response, 630)), 'Changed preview: ' + legacy);
    }
  }
  const charts = JSON.parse(await read('.open-next/charts.json', 'utf8'));
  assert.ok(Object.keys(charts).some(path => path.startsWith('/movement/chart?locale=en&v=')),
    'Missing default movement chart');
  for (const [path, file] of Object.entries(charts)) {
    const legacy = path.replace(/&v=[0-9a-f]{16}$/, '');
    assert.notEqual(legacy, path, 'Invalid chart version: ' + path);
    const redirect = await get(legacy, 307);
    assert.equal(redirect.headers.get('x-yv-graphic'), 'prebuilt', legacy + ' redirect selection');
    assert.equal(new URL(redirect.headers.get('location'), origin).href, origin + path, 'Chart redirect: ' + legacy);
    await redirect.body?.cancel();
    const response = await get(path);
    assert.equal(response.headers.get('x-yv-graphic'), 'prebuilt', path);
    const square = path.includes('format=square');
    if (square) assert.equal(response.headers.get('x-robots-tag'), 'noindex');
    const data = await png(response, square ? 1200 : 630);
    assert.ok(data.equals(await read('.open-next/assets' + file)), 'Changed poster: ' + path);
  }
  await get('/movement/chart?locale=en&v=bad', 400);
  const disabled = await get('/api/studio/workspace', 503);
  assert.match(disabled.headers.get('cache-control'), /private, no-store/);
  await get('/api/cron/post-match', 401);
  return Object.keys(charts).length;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const count = await checkAssets();
  await checkStaticPages();
  const links = await checkPreparedLinks();
  console.log('Local Worker: five prebuilt homepages, Big Games, Studio, teammate season and competition, archive, match previews,',
    count, 'prebuilt charts,', links, 'search previews, legacy redirects, Flight parity and private route guards passed.');
}
