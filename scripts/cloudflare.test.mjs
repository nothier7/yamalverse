import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handle } from '../cloudflare/public-cache.mjs';

const graphic = '/movement/chart?locale=en&format=square&v=0123456789abcdef';
const assets = { [graphic]: '/chart-archive/a.png' };
const domain = 'https://www.yamalverse.com';

function setup(headers = {}, status = 200) {
  const stored = new Map();
  const reads = [];
  const tasks = [];
  const app = { fetch(req) {
    reads.push(req);
    return new Response('live', { status, headers: {
      'content-type': 'text/html; charset=utf-8', 'cache-control': 's-maxage=300', ...headers,
    } });
  } };
  const cache = {
    match: req => stored.get(req.url)?.clone(),
    delete: req => stored.delete(req.url),
    async put(req, response) { stored.set(req.url, response); },
  };
  const env = { ASSETS: { fetch(req) {
    assert.equal(req.url, domain + assets[graphic]);
    return new Response(req.method === 'HEAD' ? null : 'poster', { headers: { 'content-type': 'image/png' } });
  } } };
  async function read(path, init, build = 'a') {
    const response = await handle(new Request(domain + path, init), env, { waitUntil: p => tasks.push(p) },
      app, assets, build, cache);
    await Promise.all(tasks);
    return response;
  }
  return { read, stored, reads };
}

test('only exact versioned public PNGs use the pre-rendered path', async () => {
  const { read, reads } = setup();
  const result = await read(graphic);
  assert.equal(result.headers.get('x-robots-tag'), 'noindex');
  assert.equal(await result.text(), 'poster');
  assert.equal((await read(graphic, { method: 'HEAD' })).body, null);
  assert.equal(reads.length, 0);
  for (const path of [graphic + '&style=foo', graphic.slice(0, -1) + 'c', graphic.split('&v')[0]]) {
    assert.equal(await (await read(path)).text(), 'live');
  }
  assert.equal(await (await read(graphic, { method: 'POST' })).text(), 'live');
});

test('only anonymous, canonical public HTML is reused within a deployment', async () => {
  const { read, reads, stored } = setup();
  await read('/', { headers: { 'x-invoke-path': '/api/studio/workspace' } });
  assert.equal(reads[0].headers.has('x-invoke-path'), false);
  await read('/');
  assert.equal(reads.length, 1);
  await read('/', undefined, 'next');
  assert.equal(reads.length, 2);
  for (const header of ['authorization', 'cookie', 'rsc', 'next-router-state-tree', 'range']) {
    await read('/', { headers: { [header]: '1' } });
  }
  for (const path of ['/?season=1', '/api/studio/workspace', '/stat-cards', '/api/cron/post-match']) {
    await read(path);
  }
  assert.equal(reads.length, 11);
  assert.equal(stored.size, 2);
});

test('private responses, errors and redirects never enter the edge cache', async () => {
  for (const [headers, status] of [
    [{ 'set-cookie': 'session=1' }, 200], [{ 'cache-control': 'private, s-maxage=300' }, 200],
    [{ 'content-type': 'text/x-component' }, 200], [{}, 307], [{}, 503],
  ]) {
    const { read, stored } = setup(headers, status);
    await read('/es');
    assert.equal(stored.size, 0);
  }
});

test('insight publication clears local homepage copies, preflight does not', async () => {
  const { read, stored } = setup();
  await read('/');
  await read('/es');
  const url = '/api/cron/revalidate?target=home-insight&phase=';
  await read(url + 'check', { method: 'POST' });
  assert.equal(stored.size, 2);
  await read(url + 'publish', { method: 'POST' });
  assert.equal(stored.size, 0);
});
