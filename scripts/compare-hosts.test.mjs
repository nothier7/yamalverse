import test from 'node:test';
import assert from 'node:assert/strict';
import { compareHosts, deployedOrigin, probeDynamic } from './compare-hosts.mjs';
import { joinInvocations } from './staging-metrics.mjs';

const prod = 'https://www.yamalverse.com';
const stage = 'https://yamalverse-staging.demo-account.workers.dev';
const local = 'http://127.0.0.1:8788';
const key = 'synthetic-credential';
const routes = ['/matches/158', '/big-games', '/matches', '/movement', '/passing', '/es/partidos/158'];

test('collects staging errors by Ray without counting failed requests as fast samples', async () => {
  let calls = 0;
  const report = await compareHosts(stage, { key, collectFailures: true, request: async url => {
    const cf = url.startsWith(stage);
    const { headers, html } = fixture(new URL(url).pathname, cf);
    if (cf && calls++ === 0) return new Response(key, { status: 503, headers });
    if (cf && calls === 36) return new Response(key, { status: 401, headers });
    return new Response(html, { headers });
  } });
  assert.equal(calls, 36);
  assert.deepEqual(report.results[0].failed, [{ round: 0, status: 503 }]);
  assert.deepEqual(report.results.at(-1).failed, [{ round: 5, status: 401 }]);
  assert.equal(report.results[0].cloudflare, null);
  assert.equal(JSON.stringify(report).includes(key), false);
});

test('count only unique invocation metrics for the staging Worker, never request headers', () => {
  const report = {
    results: [{ path: '/matches', rays: ['1', '2', '3', '4', '5', '6'].map(id => ({ id })) }],
    dynamic: [{ path: '/studio', round: 'first', ray: { id: '7' } },
      { path: '/studio', round: 'repeat', ray: { id: '8' } }],
  };
  const event = (rayId, changes) => ({ $metadata: { rayId }, $workers: {
    eventType: 'fetch', scriptName: 'yamalverse-staging', cpuTimeMs: 0, wallTimeMs: 100, outcome: 'ok',
    event: { request: { headers: { authorization: key } } }, ...changes,
  } });
  const metrics = joinInvocations(report, [
    event('1-SJC'), event('2', { cpuTimeMs: 11 }), event('3', { outcome: 'exceededCpu' }),
    event('4', { scriptName: 'production' }), event('5'), event('5'), event('6', { cpuTimeMs: null }),
    event('7', { cpuTimeMs: 10 }), event('8', { cpuTimeMs: 4 }), event('unrelated'),
  ]);
  assert.equal(metrics.rows[0].cpuMs, 0);
  assert.equal(metrics.rows.at(-1).cpuMs, 4);
  assert.equal(metrics.failures, 2);
  assert.equal(metrics.atBudget, 1);
  assert.equal(metrics.missing, 3);
  assert.equal(JSON.stringify(metrics).includes(key), false);
});

test('use only the staging workers.dev target printed by this deploy', () => {
  const deployment = 'Deployed yamalverse-staging triggers (1.40 sec)\n  ' + stage;
  assert.equal(deployedOrigin(deployment + '\nCurrent Version ID: example'), stage);
  for (const log of [stage, deployment + '.other.invalid', deployment + '/foo',
    deployment + '\n  ' + prod, deployment.replace(stage, prod), deployment.replace('triggers', 'preview')]) {
    assert.throws(() => deployedOrigin(log), /no credentials sent/);
  }
});

test('dynamic probes stay on staging even for redirects and continue after errors', async () => {
  let calls = 0;
  const request = async (url, options) => {
    calls++;
    assert.equal(new URL(url).origin, stage);
    assert.equal(options.redirect, 'manual');
    assert.equal(options.headers.Authorization, 'Bearer ' + key);
    const headers = { 'x-robots-tag': 'noindex', 'cache-control': 'private, no-store', 'content-type': 'text/html' };
    if (calls === 1) throw new Error(key);
    if (url.includes('/movement/')) {
      const location = calls === 7 ? '/movement/chart?locale=en&v=0123456789abcdef' : prod + '/movement/chart?locale=en&v=';
      return new Response(null, { status: 307, headers: { ...headers, location, 'x-yv-graphic': 'prebuilt' } });
    }
    if (url.endsWith('.png')) return new Response(key, { status: 503, headers });
    if (url !== stage + '/studio') headers['x-yv-page'] = 'prebuilt';
    return new Response('<main>stats</main>', { headers });
  };
  await assert.rejects(probeDynamic(prod, { request, key, run: 'test' }), /Invalid/);
  const results = await probeDynamic(stage, { request, key, run: 'test' });
  assert.equal(calls, 10);
  assert.equal(results.filter(r => r.ok).length, 6);
  assert.deepEqual(results.slice(6, 8).map(r => r.ok), [true, false]);
  assert.equal(JSON.stringify(results).includes(key), false);
});

test('probe exact social images and React navigation, without following metadata off site', async () => {
  const chart = '/movement/chart?locale=en&v=0123456789abcdef';
  const card = '/card-archive/158/0123456789abcdef/en-preview.png';
  const pages = [{ path: '/movement', preview: chart }, { path: '/matches/158', preview: card }];
  const request = async (url, options) => {
    const headers = { 'x-robots-tag': 'noindex', 'cache-control': 'private, no-store' };
    if (url.endsWith('?_rsc') && options.headers.rsc === '1' && options.headers.accept === 'text/x-component') {
      return new Response('0:[]', { headers: { ...headers, 'content-type': 'text/x-component', 'x-yv-navigation': 'prebuilt' } });
    }
    if (url === stage + chart || url === stage + card) {
      const png = Buffer.alloc(24);
      png.writeUInt32BE(0x89504e47);
      png.writeUInt32BE(1200, 16);
      png.writeUInt32BE(630, 20);
      return new Response(png, { headers: { ...headers, 'content-type': 'image/png', 'x-yv-graphic': 'prebuilt' } });
    }
    return new Response(null, { status: 503, headers });
  };
  const result = await probeDynamic(stage, { pages, request, key, run: 'preview' });
  assert.equal(result.length, 16);
  assert.ok(result.slice(-6).every(r => r.ok));
  pages[1].preview = '//elsewhere.invalid' + card;
  await assert.rejects(probeDynamic(stage, { pages, request, key, run: 'preview' }), /archived card/);
});

function fixture(path, staging) {
  const headers = new Headers({ 'Content-Type': 'text/html; charset=utf-8' });
  if (staging) {
    headers.set('X-YV-Page', 'prebuilt');
    headers.set('X-Robots-Tag', 'noindex, nofollow');
    headers.set('CF-Ray', '88aabbccddeeff11-SJC');
  }
  const image = prod + '/movement/chart?locale=en&amp;v=0123456789abcdef';
  const html = '<html><head></head><body><main><h1>Match</h1>Goals: ' +
    (staging ? '1' : '<!-- -->1<script>hydration()</script>') + '</main>' +
    '<title>Yamal stats</title><link href="' + prod + path + '" rel="canonical">' +
    '<meta content="' + image + '" property="og:image"/>' +
    '<meta name="twitter:image" content="' + image + '"/></body></html>';
  return { html, headers };
}

test('serial pairs alternate, only staging receives credentials, statistics omit first observations', async () => {
  const calls = [];
  let time = 0;
  const result = await compareHosts(stage, { key, now: () => time, request: async (url, options) => {
    const { origin, pathname } = new URL(url);
    const cf = origin === stage;
    const round = Math.floor(calls.length / 2) % 6;
    calls.push({ origin, pathname, options, start: time });
    time += [1000, 70, 20, 50, 10, 25][round];
    const { html, headers } = fixture(pathname, cf);
    const response = new Response(html, { headers });
    response.text = async () => {
      await Promise.resolve();
      time += 12;
      return html;
    };
    return response;
  } });
  assert.equal(calls.length, 72);
  assert.deepEqual(result.results.map(row => row.path), routes);
  let elapsed = 0;
  for (const [i, { origin, pathname, options, start }] of calls.entries()) {
    const index = Math.floor(i / 12);
    const round = Math.floor(i / 2) % 6;
    assert.equal(start, elapsed);
    elapsed += [1000, 70, 20, 50, 10, 25][round] + 12;
    assert.equal(pathname, routes[index]);
    assert.equal(origin, (index + round + i) % 2 === 0 ? prod : stage);
    assert.equal(options.method, 'GET');
    assert.equal(options.credentials, 'omit');
    assert.equal(options.redirect, 'manual');
    assert.ok(options.signal instanceof AbortSignal);
    const headers = new Headers(options.headers);
    assert.equal(headers.get('authorization'), origin === stage ? 'Bearer ' + key : null);
    assert.equal(headers.get('x-yv-benchmark'), origin === stage ? result.run + '-' + index + '-' + round : null);
    if (origin === prod) assert.ok(!JSON.stringify(options).includes(key));
  }
  assert.ok(!JSON.stringify(result).includes(key));
  for (const page of result.results) {
    assert.deepEqual(page.vercel, {
      first: { ttfb: 1000, total: 1012 }, median: { ttfb: 25, total: 37 }, p95: { ttfb: 70, total: 82 },
    });
    assert.deepEqual(page.cloudflare, page.vercel);
    assert.deepEqual(page.rays, Array(6).fill({ id: '88aabbccddeeff11', colo: 'SJC' }));
  }
});

test('untrusted URLs and missing or malformed keys fail before any traffic', async () => {
  let count = 0;
  const request = () => { count++; };
  for (const url of [
    prod, stage + '.example.org', stage + '/redirect', stage + '@evil.invalid', stage + ':3000',
    stage + '?other=1', stage.replace('https', 'http'), stage.replace('demo-account', 'account.fake'),
    stage.replace('demo-account', '-account'), 'https://staging.demo.workers.dev',
    'http://localhost:8788', 'http://127.0.0.1:8787', local + '/..', undefined,
  ]) await assert.rejects(compareHosts(url, { key, request }), /origin/);
  for (const bad of ['', 'foo bar', 'key\r\nHost:other', null]) {
    await assert.rejects(compareHosts(stage, { key: bad, request }), /YV_REHEARSAL_KEY/);
  }
  assert.equal(count, 0);
});

test('never follows a redirect or echoes diagnostics containing the token', async () => {
  let count = 0;
  await assert.rejects(compareHosts(local, { key, request: async url => {
    count++;
    if (url.startsWith(local)) return Response.redirect('https://elsewhere.invalid/' + key, 307);
    const { headers, html } = fixture(new URL(url).pathname, false);
    return new Response(html, { headers });
  } }), /Staging .* HTTP 307/);
  assert.equal(count, 2);
  await assert.rejects(compareHosts(stage, { key, request: () => { throw Error(key); } }),
    error => !error.message.includes(key) && /request failed/.test(error.message));
});

test('rejects metadata, visible content, indexing and static-selection regressions', async () => {
  for (const [mutate, reason] of [
    [f => { f.html = f.html.replace('Yamal stats', key); }, /different title/],
    [f => { f.html = f.html.replace('Goals: 1', 'Goals: 0'); }, /different text/],
    [f => { f.html = f.html.replace('158', '157'); }, /canonical/],
    [f => { f.html = f.html.replaceAll('0123456789abcdef', key); }, /different image/],
    [f => { f.html = f.html.replace('twitter:image', 'other'); }, /social images/],
    [f => f.headers.delete('x-robots-tag'), /noindex/],
    [f => f.headers.delete('x-yv-page'), /prebuilt/],
    [f => f.headers.set('content-type', 'application/json'), /expected HTML/],
  ]) {
    await assert.rejects(compareHosts(stage, { key, request: async url => {
      const cf = url.startsWith(stage);
      const f = fixture(new URL(url).pathname, cf);
      if (cf) mutate(f);
      return new Response(f.html, { headers: f.headers });
    } }), error => !error.message.includes(key) && reason.test(error.message));
  }
});
