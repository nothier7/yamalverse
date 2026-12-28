import assert from 'node:assert/strict';
import test from 'node:test';
import { checkAssets, checkHomeNavigation } from './check-cloudflare.mjs';

test('home smoke rejects stale news on either the initial visit or navigation', async () => {
  const card = '<h2>AI insight</h2><p>New story</p>';
  const wire = JSON.stringify({ __html: card });
  const probe = (body, next) => checkHomeNavigation(async (url, { headers, redirect }) => {
    assert.equal(redirect, 'error');
    if (headers?.rsc) {
      assert.equal(url, 'http://127.0.0.1:8787/?_rsc=home');
      return new Response(next, { headers: { 'x-yv-navigation': 'prebuilt' } });
    }
    assert.equal(url, 'http://127.0.0.1:8787/');
    const inline = [wire.slice(0, 8), wire.slice(8)]
      .map(piece => '<script>self.__next_f.push(' + JSON.stringify([1, piece]) + ')</script>').join('');
    return new Response('<aside aria-labelledby="home-insight-title">' + body + '</aside>' + inline,
      { headers: { 'x-yv-page': 'prebuilt' } });
  });
  await probe(card, wire);
  await assert.rejects(probe(card, 'old'), /hydration and navigation differ/);
  await assert.rejects(probe(card.replace('New', 'Old'), wire), /markup differs/);
});

const origin = 'https://www.yamalverse.com';
const version = '0123456789abcdef';
const chart = '/movement/chart?locale=en';
const canonical = chart + '&v=' + version;
const file = '/chart-archive/sample.png';
const homes = ['/', '/es', '/ca', '/pt', '/fr'];
const graphic = '/big-games-preview?locale=en&q=England&top=20&view=ranked';
const madridGraphic = '/big-games-preview?locale=en&team=club&period=season%3A2024%2F25&q=Real+Madrid&view=ranked';
const pedriGraphic = '/teammates-preview?locale=en&view=pitch&partner=250465';
const ligaQuery = 'team=club&period=2024%2F25&competition=laliga&partner=250465';
const liga = '/teammates?' + ligaQuery;
const ligaGraphic = '/teammates-preview?locale=en&' + ligaQuery;
const graphics = [graphic, madridGraphic, pedriGraphic, ligaGraphic];
const pitch = '/teammates?view=pitch&partner=250465&utm_source=statcard&utm_medium=share';
const report = '/top-right-lamine';
const studio = '/studio?graphic=top-right';
const presets = ['', 'season=2025', 'league=La+Liga', 'season=2025&league=La+Liga'].flatMap(scope =>
  ['', 'chart=radar', 'chart=radar&minutes=900'].flatMap(filter => {
    const q = [scope, filter].filter(Boolean).join('&');
    return q ? [report + '?' + q, studio + '&' + q] : [report, studio];
  }));
const unknownPin = studio + '&pin=p_missing_smoke_check';
const date = (season, liga) => season + (liga ? '-10-03' : '-10-04');

function pitchPage(url) {
  if (url.searchParams.has('pin')) return '<main>No graphic is available for this selection.</main>';
  const { season = '2026', league = 'Top 5 leagues', chart = 'scatter', minutes = '450' } = Object.fromEntries(url.searchParams);
  const editor = url.pathname === '/studio';
  const link = (editor ? report + '?' : studio + '&') + new URLSearchParams({ season, league, chart, minutes });
  const marker = [chart, season, date(season, league === 'La Liga')].join(':');
  return '<main data-yv-pitch="' + marker + '"><a href="' + link.replaceAll('&', '&amp;') + '">Edit</a>' +
    (editor ? '<canvas role="img"></canvas>' : '<svg role="img"></svg>') + '</main>';
}
const pitchHtml = '<meta property="og:url" content="' + origin + '/teammates?view=pitch&amp;partner=250465">' +
  '<meta property="og:image" content="' + origin + pedriGraphic + '">' +
  '<meta name="twitter:image" content="' + origin + pedriGraphic + '">' +
  '<main><button aria-pressed="true">On the pitch</button><div data-yv-teammate="view=pitch&amp;partner=250465">' +
  '<h2>Yamal <span>×</span> Pedri</h2></div></main>';
const ligaHtml = '<meta property="og:url" content="' + origin + liga + '">' +
  '<meta property="og:image" content="' + origin + ligaGraphic + '">' +
  '<meta name="twitter:image" content="' + origin + ligaGraphic + '">' +
  '<main><button aria-pressed="true">Starts</button><div data-yv-teammate="' + ligaQuery.replaceAll('&', '&amp;') + '">' +
  '<h2>Yamal <span>×</span> Pedri</h2><p>2024/25 · La Liga</p>' +
  '<table><tr><td>28</td><th>Starts</th><td>3</td></tr></table></div></main>';
const png = Buffer.alloc(24);
png.writeUInt32BE(0x89504e47);
png.writeUInt32BE(1200, 16);
png.writeUInt32BE(630, 20);

async function run({ skip, stale, redirectTo = canonical, wrongCanonical, wrongHeight, alterPitch } = {}) {
  const reads = new Set();
  const agents = [];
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
    if (path.startsWith('/_yv-pages/')) return new Response(null, { status: path === skip ? 200 : 404 });
    if (url.pathname === report || url.searchParams.get('graphic') === 'top-right') {
      headers.set('content-type', 'text/html; charset=utf-8');
      const prebuilt = presets.includes(path);
      if (path === skip ? !prebuilt : prebuilt) headers.set('x-yv-page', 'prebuilt');
      const html = pitchPage(url);
      return new Response(alterPitch?.(path, html) ?? html, { headers });
    }
    if (path === pitch || path === liga) {
      if (path === liga) assert.equal(sent['user-agent'], 'Twitterbot/1.0');
      if (skip !== path) headers.set('x-yv-page', 'prebuilt');
      headers.set('content-type', 'text/html');
      headers.set('x-yv-result', 'prepared');
      return new Response(path === pitch ? pitchHtml : ligaHtml, { headers });
    }
    if (url.search && ['/studio', '/big-games'].includes(url.pathname)) {
      const kind = url.pathname.slice(1);
      const england = url.searchParams.get('q') === 'England';
      agents.push(sent['user-agent'] ?? sent['sec-fetch-dest']);
      headers.set('content-type', 'text/html');
      headers.set('x-yv-page', 'prebuilt');
      headers.set('x-yv-shell', kind);
      if (skip !== kind) headers.set('x-yv-result', kind === 'studio' ? 'indexed' : 'prepared');
      const image = kind === 'studio' ? '/og-image.jpeg' : england ? graphic : madridGraphic;
      const summary = kind === 'studio' ? '<p lang="en">First 100 games · Club &amp; country · Goals · Yamal 21 / Ronaldo 17' :
        (england ? '<p>All competitions · vs England · Top 20 opponents' :
          '<p>Barcelona · 2024/25 · vs Real Madrid · Top 10 opponents') + ' · Games: 3 · Goals: 1 · Assists: 2';
      return new Response('<meta property="og:image" content="' + origin + image +
        '"><main ' + (kind === 'studio' ? 'data-yv-studio="public" ' : '') +
        'data-yv-shell="' + kind + '"><section data-yv-result="' + kind + '">' +
        summary + '</p></section></main>', { headers });
    }
    if (url.pathname === '/studio') {
      if (!sent && skip !== path) headers.set('x-yv-page', 'prebuilt');
      return new Response('<link rel="canonical" href="' + origin + '/studio"/>' +
        '<main data-yv-studio="public"><section id="race-preview"></section></main>', { headers });
    }
    if (path === chart || path === canonical || path.endsWith('.png') || graphics.includes(path)) {
      if (path !== skip && !path.startsWith('/card-archive/')) headers.set('x-yv-graphic', 'prebuilt');
      if (path === chart) {
        headers.set('location', redirectTo);
        return new Response(null, { status: 307, headers });
      }
      headers.set('content-type', 'image/png');
      if (wrongHeight === path) return new Response(Buffer.from(png).fill(0, 20), { headers });
      return new Response(path === stale ? Buffer.concat([png, png]) : png, { headers });
    }
    if (homes.includes(path) && path !== skip) headers.set('x-yv-page', 'prebuilt');
    const href = origin + (path === wrongCanonical ? '/wrong' : path);
    return new Response('<link rel="canonical" href="' + href + '"/><meta property="og:image" content="' +
      origin + '/card-archive/158/' + version + '/en-preview.png"/>', { headers });
  }, async path => {
    const projection = path.match(/^\.open-next\/assets\/_yv-pages\/pitch-(2025|2026)-(all|liga)\.json$/);
    if (projection) return JSON.stringify({ season: projection[1], cutoff: date(projection[1], projection[2] === 'liga') });
    if (path === '.next/cache/card-archive.json') return JSON.stringify({ 158: version });
    if (path === '.open-next/charts.json') return JSON.stringify({ [canonical]: file });
    assert.equal(path, '.open-next/assets' + file);
    return png;
  });
  assert.equal(count, 1);
  assert.deepEqual(agents.sort(), [...Array(3).fill('Twitterbot/1.0'), ...Array(3).fill('document')]);
  assert.ok(graphics.every(path => reads.has(path)) && reads.has(pitch) && reads.has(liga));
  for (const path of [...presets, unknownPin]) assert.ok(reads.has(path), path);
  for (const path of homes) assert.ok(reads.has(path), path);
  for (const lang of ['en', 'es', 'ca', 'pt', 'fr']) {
    assert.ok(reads.has('/cards/match/158/' + lang + '-preview.png'), lang);
  }
}

test('Top Right presets and unresolvable pins must take their own route', async () => {
  for (const skip of presets) await assert.rejects(run({ skip }), /Top Right routing/);
  await assert.rejects(run({ skip: unknownPin }), /Unknown pin/);
  await assert.rejects(run({ skip: '/_yv-pages/pitch-2025-liga.json' }), /HTTP 200/);
  await assert.rejects(run({ alterPitch: path => path === unknownPin ? pitchPage(new URL(studio, origin)) : undefined }),
    /No graphic is available/);
});

test('Top Right rejects a 200 fallback, script-only markers, missing charts and substituted selections', async () => {
  for (const [path, edit, error] of [
    [report, () => '<main role="alert">Unavailable</main>', /Top Right snapshot/],
    [studio, html => '<script>' + html + '</script>', /Top Right snapshot/],
    [studio, html => html.replace('canvas', 'div'), /Top Right chart/],
    [report + '?chart=radar', html => html.replace('radar', 'scatter'), /Top Right snapshot/],
    [studio + '&season=2025', html => html.replace('2025', '2026'), /Top Right snapshot/],
    [studio + '&chart=radar', html => html.replace('-10-04', '-10-03'), /Top Right snapshot/],
    [report + '?league=La+Liga&chart=radar', html => html.replace('La+Liga', 'Top+5+leagues'), /Top Right league/],
    [studio + '&season=2025&league=La+Liga&chart=radar&minutes=900',
      html => html.replace('minutes=900', 'minutes=450'), /Top Right minutes/],
  ]) {
    await assert.rejects(run({ alterPitch: (url, html) => url === path ? edit(html) : html }), error);
  }
});

test('crawler and browser results, pitch navigation and shared images require prebuilt assets', async () => {
  for (const skip of ['studio', 'big-games', pitch, liga]) await assert.rejects(run({ skip }), /Wrong shared selection/);
  for (const path of graphics) {
    await assert.rejects(run({ skip: path }), /Wrong graphic selection/);
    await assert.rejects(run({ wrongHeight: path }), /630/);
  }
});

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
