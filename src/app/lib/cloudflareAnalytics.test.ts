import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BEACON_SRC, cloudflareBeacon } from './cloudflareAnalytics.ts';

const enabled = {
  origin: 'https://www.yamalverse.com',
  token: 'example-public-token',
  scripts: [{ src: '/_next/static/chunks/main.js', dataset: {} }],
};

test('manual analytics requires a public token and the exact HTTPS production origin', () => {
  assert.equal(cloudflareBeacon(enabled), JSON.stringify({ token: enabled.token }));
  for (const token of [undefined, '', '   ']) {
    assert.equal(cloudflareBeacon({ ...enabled, token }), null);
  }
  for (const origin of [
    'http://localhost:8787', 'https://yamalverse-staging.example.workers.dev',
    'https://yamalverse-production.example.workers.dev', 'https://example.vercel.app',
    'http://www.yamalverse.com', 'https://yamalverse.com', 'https://www.yamalverse.com:8443',
    'https://www.yamalverse.com.example.org',
  ]) assert.equal(cloudflareBeacon({ ...enabled, origin }), null);
});

test('an existing beacon prevents a second install on remount or after edge injection', () => {
  for (const script of [
    { src: BEACON_SRC, dataset: {} },
    { src: BEACON_SRC + '/version', dataset: {} },
    { src: '/cdn-cgi/beacon.js', dataset: { cfBeacon: '{}' } },
  ]) {
    assert.equal(cloudflareBeacon({ ...enabled, scripts: [...enabled.scripts, script] }), null);
  }
});
