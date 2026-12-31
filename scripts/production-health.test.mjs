import assert from 'node:assert/strict';
import test from 'node:test';
import { checkApex, checkSite, checkWithRetry } from './production-health.mjs';

const origin = 'https://www.yamalverse.com';
const build = 'release-42';
const verification = '<meta name="google-site-verification" content="verified">';
const home = '<main><h2 id="home-insight-title">Form guide</h2></main>';
const canonical = path => '<link rel="canonical" href="' + origin + path + '">';
const robots = 'User-agent: *\nAllow: /\nDisallow: /*/chart?*format=square\nSitemap: ' + origin + '/sitemap.xml\n';
const urls = [origin + '/big-games', ...Array.from({ length: 999 }, (_, i) => origin + '/matches/' + (i + 1))];
const sitemap = entries => '<urlset>' + entries.map(url => '<url><loc>' + url + '</loc></url>').join('') + '</urlset>';

test('apex monitor checks both protocols and rejects the disabled origin, loops and dropped query strings', async () => {
  const seen = [];
  const redirect = (change = {}) => async (url, options) => {
    const { protocol, hostname, pathname, search } = new URL(url);
    assert.equal(hostname, 'yamalverse.com');
    assert.equal(options.redirect, 'manual');
    seen.push(protocol);
    return new Response(null, {
      status: 308, headers: { 'cf-ray': 'edge', location: origin + pathname + search }, ...change,
    });
  };
  await checkApex(redirect());
  assert.deepEqual(seen.sort(), ['http:', 'https:']);
  for (const change of [
    { status: 402, headers: { 'x-vercel-error': 'DEPLOYMENT_DISABLED' } },
    { status: 302 }, { headers: { 'cf-ray': 'edge', location: origin + '/chance-creation' } },
    { headers: { 'cf-ray': 'edge', location: 'https://yamalverse.com/chance-creation?view=zones' } },
    { headers: { location: origin + '/chance-creation?view=zones' } },
  ]) await assert.rejects(checkApex(redirect(change)), /apex redirect/);
});

function fixture() {
  const pages = {
    '/': { body: canonical('') + verification + home, headers: { 'x-yv-build': build } },
    '/es': { body: canonical('/es') + '<main>Estadísticas de su carrera</main>' },
    '/big-games': { body: canonical('/big-games') + '<main>Big games</main>' },
    '/studio': { body: canonical('/studio') + '<main><section id="race-preview"></section></main>' },
    '/robots.txt': { body: robots },
    '/sitemap.xml': { body: sitemap(urls) },
  };
  const request = async (url, options) => {
    const path = new URL(url).pathname;
    assert.equal(url, origin + path);
    assert.equal(options.redirect, 'manual');
    assert.equal(options.headers['x-yv-check'], path === '/' ? 'release' : undefined);
    const { body, status = 200, headers, edge = true } = pages[path];
    return new Response(body, { status, headers: { ...(edge && { 'cf-ray': 'edge' }), ...headers } });
  };
  return { pages, request };
}

test('probe cookie-bearing English and Spanish homepages on the candidate and scheduled monitor, not the old baseline', async () => {
  const { request } = fixture();
  const seen = [];
  const visitor = (url, options) => {
    if (options.headers.cookie) seen.push(new URL(url).pathname);
    return request(url, options);
  };
  await checkSite({ request: visitor });
  assert.deepEqual(seen, []);
  for (const options of [{ build }, { checkVisitors: true }]) {
    seen.length = 0;
    await checkSite({ request: visitor, ...options });
    assert.deepEqual(seen.sort(), ['/', '/es']);
  }
});

test('healthy anonymous pages must not hide a returning visitor 500 or an empty error shell', async () => {
  const { request } = fixture();
  for (const path of ['/', '/es']) {
    for (const status of [500, 200]) {
      const broken = (url, options) => options.headers.cookie && url === origin + path
        ? new Response(canonical(path) + 'Internal Server Error', { status, headers: { 'cf-ray': 'edge', 'x-yv-build': build } })
        : request(url, options);
      await assert.rejects(checkSite({ request: broken, build }), status === 500 ? /500/ : /Invalid document/);
    }
  }
});

test('accept a complete site at the requested build and an unpinned scheduled check', async () => {
  const { pages, request } = fixture();
  assert.equal(await checkSite({ request, build }), 1000);
  pages['/'].body = canonical('/') + verification + home;
  delete pages['/'].headers;
  assert.equal(await checkSite({ request }), 1000);
  await assert.rejects(checkSite({ request, build }), /Build not visible/);
});

test('reject stale versions, redirects and Vercel responses even with healthy HTML', async () => {
  const { pages, request } = fixture();
  await assert.rejects(checkSite({ request, build: 'next-release' }), /Build not visible/);
  pages['/studio'].status = 308;
  await assert.rejects(checkSite({ request }), /Unexpected response: \/studio \(308\)/);
  pages['/studio'].status = 200;
  pages['/studio'].headers = { 'x-vercel-id': 'old-origin' };
  await assert.rejects(checkSite({ request }), /Unexpected response: \/studio/);
  delete pages['/studio'].headers;
  pages['/sitemap.xml'].edge = false;
  await assert.rejects(checkSite({ request }), /Unexpected response: \/sitemap\.xml/);
});

test('reject wrong canonicals, indexing blocks and missing verification or page content', async () => {
  for (const [path, edit, error] of [
    ['/big-games', { body: canonical('/studio') + '<main>Big games</main>' }, /Invalid document: \/big-games/],
    ['/studio', { headers: { 'x-robots-tag': 'googlebot: NOINDEX, nofollow' } }, /Indexing disabled: \/studio/],
    ['/', { body: canonical('') + verification + home + '<meta name="robots" content="noindex">' }, /Invalid document/],
    ['/', { body: canonical('') + home }, /Missing homepage verification/],
    ['/', { body: canonical('') + verification + '<main></main>' }, /Missing homepage/],
    ['/studio', { body: canonical('/studio') + '<main>Unavailable</main>' }, /Studio preview/],
    ['/robots.txt', { body: robots.replace('Allow: /', 'Disallow: /') }, /crawler rules/],
    ['/robots.txt', { body: robots.replace('/sitemap.xml', '/big-games') }, /crawler rules/],
    ['/robots.txt', { body: robots.replace('/sitemap.xml', '/sitemap.xml.bad') }, /crawler rules/],
  ]) {
    const { pages, request } = fixture();
    Object.assign(pages[path], edit);
    await assert.rejects(checkSite({ request }), error);
  }
});

test('reject short, duplicate or off-site sitemaps and require the Big Games URL', async () => {
  for (const entries of [
    urls.slice(0, 999), [...urls, urls[1]], [...urls, origin + '.example.com/matches/1000'],
    [...urls, 'http://www.yamalverse.com/matches/1000'], [...urls.slice(1), origin + '/studio'],
  ]) {
    const { pages, request } = fixture();
    pages['/sitemap.xml'].body = sitemap(entries);
    await assert.rejects(checkSite({ request }), /inconsistent sitemap/);
  }
});

test('stop retrying as soon as the new build appears', async () => {
  const { pages, request } = fixture();
  pages['/'].headers['x-yv-build'] = 'old';
  const waits = [];
  const count = await checkWithRetry({ request, build }, async delay => {
    waits.push(delay);
    pages['/'].headers['x-yv-build'] = build;
  });
  assert.equal(count, 1000);
  assert.deepEqual(waits, [5000]);
});

test('surface the last failure after five attempts with bounded delays', async () => {
  const { pages, request } = fixture();
  const waits = [];
  pages['/'].status = 503;
  await assert.rejects(checkWithRetry({ request, build }, async delay => {
    waits.push(delay);
    if (waits.length === 4) pages['/'].status = 502;
  }), /Unexpected response: \/ \(502\)/);
  assert.deepEqual(waits, [5000, 10000, 15000, 20000]);
});
