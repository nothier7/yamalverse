import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clientAddress, isProduction } from './hosting.ts';

const worker = { NEXT_PUBLIC_HOSTING_PLATFORM: 'cloudflare', YV_ENVIRONMENT: 'production' };

test('public writes and billing require explicit production on the serving host', () => {
  assert.equal(isProduction({}), false);
  assert.equal(isProduction({ YV_ENVIRONMENT: 'production' }), false);
  assert.equal(isProduction({ NEXT_PUBLIC_HOSTING_PLATFORM: 'cloudflare' }), false);
  assert.equal(isProduction({ ...worker, VERCEL_ENV: 'preview' }), false);
  assert.equal(isProduction({ ...worker, YV_ENVIRONMENT: 'preview' }), false);
  assert.equal(isProduction(worker), true);
  assert.equal(isProduction({ VERCEL_ENV: 'production' }), true);
});

test('rate limiting uses only the serving proxy’s client IP header', () => {
  const headers = new Headers({ 'cf-connecting-ip': '192.0.2.1', 'x-real-ip': '192.0.2.2',
    'x-forwarded-for': '192.0.2.3' });
  assert.equal(clientAddress(headers, worker), '192.0.2.1');
  assert.equal(clientAddress(headers, { VERCEL_ENV: 'production' }), '192.0.2.2');
  headers.delete('cf-connecting-ip');
  assert.equal(clientAddress(headers, worker), 'unknown');
});
