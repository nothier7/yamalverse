import assert from 'node:assert/strict';
import test from 'node:test';
import { chartRequest, chartResponse, unavailable, versionedChart } from './chartCache.ts';
import { cupGames, movementImage, readMovementChart } from './movement.ts';
import { siteLanguages } from './siteLanguages.ts';

const request = (href: string) => new Request(new URL(href, 'https://www.yamalverse.com'));
const href = movementImage('en');
const canonical = versionedChart(href, cupGames);

test('a corrected historical record changes the URL, identical reports retain it', () => {
  assert.match(canonical, /^\/movement\/chart\?locale=en&v=[0-9a-f]{16}$/);
  assert.equal(versionedChart(href, structuredClone(cupGames)), canonical);
  const corrected = structuredClone(cupGames);
  corrected[0].offers.received++;
  assert.notEqual(versionedChart(href, corrected), canonical);
});

test('only exact, current chart requests render; aliases converge without caching arbitrary keys', async () => {
  for (const alias of [
    href,
    canonical.replace('locale=en', 'locale=%65n'),
    canonical.replace(/\?(.*)&(.*)/, '?$2&$1'),
    versionedChart(href, []),
  ]) {
    const response = await chartResponse(request(alias), {
      href, report: cupGames, render: () => assert.fail('redirect must skip rasterization'),
    });
    assert.equal(response.status, 307);
    assert.equal(response.headers.get('location'), canonical);
    assert.equal(response.headers.get('cache-control'), alias === href ? 'public, max-age=60, s-maxage=300' : 'no-store');
  }
});

test('all locales and both aspect ratios round-trip, only square downloads are noindex', async () => {
  for (const locale of siteLanguages) for (const square of [false, true]) {
    const href = movementImage(locale, cupGames[0].id, square);
    const req = request(versionedChart(href, cupGames));
    const url = chartRequest(req);
    assert.ok(url);
    const selection = readMovementChart(url);
    assert.equal(selection.status, 200);
    assert.equal(selection.square, square);
    assert.equal(selection.locale, locale);
    const response = await chartResponse(req, { href, report: cupGames, render: async () => new ArrayBuffer(3) });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type'), 'image/png');
    assert.match(response.headers.get('cache-control') ?? '', /s-maxage=2592000/);
    assert.equal(response.headers.get('x-robots-tag'), square ? 'noindex' : null);
    assert.equal((await response.arrayBuffer()).byteLength, 3);
  }
});

test('reject malformed versions, preserve invalid filter checks and never cache failures', async () => {
  for (const v of ['', 'xyz', '0'.repeat(600), '0000000000000000&v=0000000000000000']) {
    assert.equal(chartRequest(request(href + '&v=' + v)), null);
  }
  const url = chartRequest(request(canonical + '&unknown=1'));
  assert.ok(url);
  assert.equal(readMovementChart(url).status, 400);
  const failure = await chartResponse(request(canonical), {
    href, report: cupGames, render: async () => { throw Error('render failed'); },
  });
  assert.equal(failure.status, 503);
  for (const response of [failure, unavailable(400), unavailable(404)]) {
    assert.equal(response.headers.get('cache-control'), 'no-store');
  }
});

test('HEAD validates the current report and sends PNG headers without rendering', async () => {
  const chart = { href, report: cupGames, render: () => assert.fail('HEAD rendered a PNG') };
  const head = (path: string) => chartResponse(new Request(request(path), { method: 'HEAD' }), chart);
  const response = await head(canonical);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'image/png');
  assert.equal(response.body, null);
  assert.equal((await head(versionedChart(href, []))).status, 307);
});

test('overlapping public Node renders share only the same exact URL and retry failures', async () => {
  let calls = 0;
  const render = async () => new Uint8Array([++calls]).buffer;
  const get = (url: string) => chartResponse(request(url), { href, report: cupGames, render });
  const [first, second] = await Promise.all([get(canonical), get(canonical)]);
  const cloudflare = process.env.NEXT_PUBLIC_HOSTING_PLATFORM === 'cloudflare';
  assert.equal(calls, cloudflare ? 2 : 1);
  assert.deepEqual([...new Uint8Array(await first.arrayBuffer())], [1]);
  assert.deepEqual([...new Uint8Array(await second.arrayBuffer())], [calls]);
  const fail = () => chartResponse(request(canonical), {
    href, report: cupGames, render: async () => { throw new Error('temporary failure'); },
  });
  assert.deepEqual((await Promise.all([fail(), fail()])).map(r => r.status), [503, 503]);
  assert.equal((await get(canonical)).status, 200);
});
