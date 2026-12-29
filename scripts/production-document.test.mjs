import test from 'node:test';
import assert from 'node:assert/strict';
import { gzipSync, gunzipSync } from 'node:zlib';
import { productionDocument } from '../cloudflare/production-document.mjs';

const host = 'https://www.yamalverse.com';
const site = '1'.repeat(32);
const headers = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=0' };

test('visitor HTML uses the configured manual beacon without changing precompressed bytes', async () => {
  const req = new Request(host + '/big-games', { headers: { 'accept-encoding': 'br, gzip' } });
  const page = new Response(gzipSync('<main>Big Games</main>'), {
    headers: { ...headers, 'content-encoding': 'gzip', 'x-yv-page': 'prebuilt' },
  });
  const res = productionDocument(req, page, 'deploy', site);
  assert.equal(res.headers.get('cache-control'), 'public, max-age=0, no-transform');
  assert.equal(res.headers.get('content-encoding'), 'gzip');
  assert.equal(gunzipSync(await res.arrayBuffer()).toString(), '<main>Big Games</main>');
  assert.equal(res.headers.get('x-yv-build'), null);
});

test('only a homepage check identifies the build; preserve private responses and content negotiation', () => {
  for (const [encoding, expected] of [['br, gzip', 'gzip'], ['gzip;q=0', null], ['', null]]) {
    const req = new Request(host, { headers: { 'x-yv-check': 'release', 'accept-encoding': 'br, gzip' } });
    req.cf = { clientAcceptEncoding: encoding };
    const res = productionDocument(req, new Response('home', { headers }), 'deploy', site);
    assert.equal(res.headers.get('cache-control'), 'private, no-store, no-transform');
    assert.equal(res.headers.get('x-yv-build'), 'deploy');
    assert.equal(res.headers.get('content-encoding'), expected);
  }
});

test('other origins, flights, APIs, disabled analytics and redirects stay untouched', () => {
  for (const [url, type, token, status = 200] of [
    [host, 'text/x-component', site], [host + '/api/foo', 'application/json', site],
    ['https://example.org', 'text/html', site], [host, 'text/html', ''], [host, 'text/html', site, 308],
  ]) {
    const res = new Response('', { status, headers: { 'content-type': type } });
    assert.equal(productionDocument(new Request(url), res, 'deploy', token), res);
  }
});
