import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { localizedPath, siteLanguages } from '../src/app/lib/siteLanguages.ts';
import { browserLogo, browserLogos } from '../src/app/components/browserLogos.ts';
import { matchPreviewPath } from './verify-seo-images.mjs';
import { checkPreparedLinks, checkStaticPages } from './check-static-pages.mjs';
import { pitch, selectedResult, sharedGraphics, sharedHeaders, sharedLinks } from './compare-hosts.mjs';

// Exercise the actual Worker on loopback only. Do not send credentials or
// follow canonical redirects out to production.
const origin = 'http://127.0.0.1:8787';
const production = 'https://www.yamalverse.com';

// Both unavailable states are HTTP 200. Require the populated chart and
// its link back to the same selection, not a marker hidden in Flight data.
async function checkPitch(get, read) {
  const report = '/top-right-lamine';
  const editor = '/studio?graphic=top-right';
  for (const [season, scope] of [['2026', 'all'], ['2025', 'all'], ['2026', 'liga'], ['2025', 'liga']]) {
    const file = '/_yv-pages/pitch-' + season + '-' + scope + '.json';
    const snapshot = JSON.parse(await read('.open-next/assets' + file, 'utf8'));
    assert.equal(snapshot.season, season, file);
    assert.match(snapshot.cutoff, /^\d{4}-\d{2}-\d{2}$/, file);
    await (await get(file, 404)).body?.cancel();
    const league = scope === 'liga' ? 'La Liga' : 'Top 5 leagues';
    const probes = [['scatter', '450'], ['radar', '450'], ['radar', '900']];
    for (const [chart, minutes] of probes) {
      for (const studio of [false, true]) {
        const url = new URL(studio ? editor : report, origin);
        if (season !== '2026') url.searchParams.set('season', season);
        if (scope === 'liga') url.searchParams.set('league', league);
        if (chart === 'radar') url.searchParams.set('chart', chart);
        if (minutes !== '450') url.searchParams.set('minutes', minutes);
        const path = url.pathname + url.search;
        const res = await get(path);
        assert.equal(res.headers.get('x-yv-page'), 'prebuilt', 'Top Right routing: ' + path);
        assert.match(res.headers.get('content-type') ?? '', /^text\/html\b/, path);
        assert.ok(!res.headers.has('set-cookie'), path);
        const html = (await res.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
        const marker = html.match(/<main\b[^>]* data-yv-pitch="([^"]+)"/)?.[1];
        assert.equal(marker, [chart, season, snapshot.cutoff].join(':'), 'Top Right snapshot: ' + path);
        assert.match(html, studio ? /<canvas\b[^>]*role="img"/ : /<svg\b[^>]*role="img"/, 'Top Right chart: ' + path);
        const prefix = studio ? report + '?' : editor + '&';
        const target = Array.from(html.matchAll(/<a\b[^>]* href="([^"]+)"/g), m => m[1].replaceAll('&amp;', '&'))
          .find(href => href.startsWith(prefix));
        assert.ok(target, 'Missing Top Right link: ' + path);
        const params = new URL(target, origin).searchParams;
        for (const [key, value] of Object.entries({ season, chart, league, minutes })) {
          assert.deepEqual(params.getAll(key), [value], 'Top Right ' + key + ': ' + path);
        }
      }
    }
  }
  const missing = await get(editor + '&pin=p_missing_smoke_check');
  assert.ok(!missing.headers.has('x-yv-page'), 'Unknown pin received a preset');
  const html = await missing.text();
  assert.match(html, /No graphic is available for this selection/);
  assert.doesNotMatch(html, /data-yv-pitch=|<canvas\b/);
}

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
  await checkPitch(get, read);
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

// A form-guide template can be valid even when its live card is not. Check
// the Worker responses together, including Next's inline hydration payload.
export async function checkHomeNavigation(request = fetch) {
  const page = await request(origin + '/', { redirect: 'error' });
  const route = await request(origin + '/?_rsc=home', { redirect: 'error', headers: { rsc: '1' } });
  assert.equal(page.headers.get('x-yv-page'), 'prebuilt');
  assert.equal(route.headers.get('x-yv-navigation'), 'prebuilt');
  const html = await page.text();
  const flight = await route.text();
  const inline = [...html.matchAll(/self\.__next_f\.push\((\[1,.*?\])\)<\/script>/gs)]
    .map(match => JSON.parse(match[1])[1]).join('');
  assert.ok(flight.length && inline === flight, 'Homepage hydration and navigation differ');
  const aside = html.match(/<aside aria-labelledby="home-insight-title"[^>]*>([\s\S]*?)<\/aside>/)?.[1];
  assert.ok(aside, 'Missing homepage card');
  if (aside.includes('>AI insight<')) {
    assert.ok(flight.includes(JSON.stringify(aside)), 'Insight markup differs from navigation');
  } else {
    assert.ok(aside.includes('Form guide') && flight.includes('Form guide'), 'Missing form guide');
  }
}

async function checkBrowserAssets() {
  const home = await (await fetch(origin, { redirect: 'error' })).text();
  for (const key of Object.keys(browserLogos)) {
    const path = browserLogo(key, 'cloudflare');
    if (key === 'navbar' || key === 'matchday') assert.ok(home.includes('src="' + path + '"'), path);
    const logo = await fetch(origin + path, { redirect: 'error' });
    assert.equal(logo.status, 200, path);
    assert.equal(logo.headers.get('content-type'), 'image/webp', path);
    const bytes = Buffer.from(await logo.arrayBuffer());
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', path);
    assert.ok(bytes.length < 32 * 1024, path);
  }
  // A tab opened before the switch can still request an optimized Vercel image.
  const old = await fetch(origin + '/_next/image?url=%2Fyamal-logo.png&w=96&q=75', { redirect: 'error' });
  assert.equal(old.status, 200, 'Legacy image URL');
  assert.match(old.headers.get('content-type') ?? '', /^image\//);
  assert.ok((await old.arrayBuffer()).byteLength);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const count = await checkAssets();
  await checkBrowserAssets();
  await checkHomeNavigation();
  await checkStaticPages();
  const links = await checkPreparedLinks();
  console.log('Local Worker: five prebuilt homepages, Big Games, Top Right reports and Studio charts, teammate season and competition, archive, match previews,',
    count, 'prebuilt charts,', links, 'search previews, legacy redirects, Flight parity and private route guards passed.');
}
