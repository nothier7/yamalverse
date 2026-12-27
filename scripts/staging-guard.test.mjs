import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { rehearsal } from '../cloudflare/staging-guard.mjs';

const key = 'a'.repeat(64);
const credentials = { authorization: 'Bearer ' + key };
const staging = {
  YV_ENVIRONMENT: 'staging',
  YV_PREVIEW_DIGEST: createHash('sha256').update(key).digest('hex'),
  YV_PREVIEW_UNTIL: String(Date.now() + 60_000),
};
const request = (path, headers = {}, method = 'GET') =>
  new Request('https://staging.invalid' + path, { headers, method });
function privateResponse(response, status) {
  assert.equal(response.status, status);
  assert.match(response.headers.get('cache-control'), /private, no-store/);
  assert.match(response.headers.get('x-robots-tag'), /noindex/);
  assert.equal(response.headers.has('set-cookie'), false);
}

test('staging rejects absent, incorrect and expired keys before accessing app or assets', async () => {
  for (const path of ['/', '/spain.png', '/_next/static/a.js', '/_yv-pages/matches/158.html.gz']) {
    for (const [headers, env] of [
      [{}, staging], [{ authorization: 'Bearer ' + 'b'.repeat(64) }, staging],
      [credentials, { ...staging, YV_ENVIRONMENT: 'production' }], [credentials, {}],
      [credentials, { ...staging, YV_PREVIEW_UNTIL: '0' }],
    ]) privateResponse(await rehearsal(request(path, headers), env), 401);
  }
  const robots = await rehearsal(request('/robots.txt'), staging);
  privateResponse(robots, 200);
  assert.equal(await robots.text(), 'User-agent: *\nDisallow: /\n');
});

test('valid staging access cannot touch API endpoints, private assets or mutations', async () => {
  for (const path of ['/api/studio/workspace', '/api/cron/post-match', '/_yv-pages/report.html.gz', '/_yv-cache/a']) {
    privateResponse(await rehearsal(request(path, credentials), staging), 404);
  }
  for (const method of ['POST', 'DELETE', 'PUT', 'PATCH']) {
    privateResponse(await rehearsal(request('/', credentials, method), staging), 405);
  }
});

test('only anonymous reads reach the app; credentials and cookie responses stay out', async () => {
  const headers = { ...credentials, cookie: 'session=example', 'x-yv-benchmark': 'run' };
  const read = (req, env) => {
    for (const name of Object.keys(headers)) assert.equal(req.headers.has(name), false);
    if (env) assert.deepEqual(Object.keys(env).sort(), ['ASSETS', 'WORKER_SELF_REFERENCE', 'YV_ENVIRONMENT']);
    return new Response('ok', { headers: { 'set-cookie': 'session=example', 'x-yv-page': 'prebuilt' } });
  };
  const env = { ...staging, ASSETS: { fetch: read }, CRON_SECRET: 'not-public' };
  for (const path of ['/matches/158', '/_next/static/test.js']) {
    const res = await rehearsal(request(path, headers), env, {}, { fetch: read });
    privateResponse(res, 200);
    assert.equal(res.headers.get('x-yv-page'), 'prebuilt');
  }
});

test('dedicated worker and assets are gated and never bind to production', () => {
  const config = JSON.parse(readFileSync('wrangler.staging.jsonc', 'utf8'));
  assert.equal(config.name, 'yamalverse-staging');
  assert.equal(config.main, 'cloudflare/staging.mjs');
  assert.equal(config.assets.run_worker_first, true);
  assert.equal(config.preview_urls, false);
  assert.deepEqual(config.services, [{ binding: 'WORKER_SELF_REFERENCE', service: config.name }]);
  assert.deepEqual(config.vars, { YV_ENVIRONMENT: 'staging' });
  for (const key of ['route', 'routes', 'triggers', 'env', 'r2_buckets', 'd1_databases', 'kv_namespaces']) {
    assert.equal(key in config, false);
  }
});
