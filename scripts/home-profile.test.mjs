import assert from 'node:assert/strict';
import test from 'node:test';
import { profileHome } from './compare-hosts.mjs';
import { homeProfile } from '../cloudflare/home-profile.mjs';
import { rehearsal } from '../cloudflare/staging-guard.mjs';
import { createHash } from 'node:crypto';

const stage = 'https://yamalverse-staging.demo.workers.dev';
const key = 'e'.repeat(64);
const env = { YV_ENVIRONMENT: 'staging', YV_PREVIEW_UNTIL: Date.now() + 60000,
  YV_PREVIEW_DIGEST: createHash('sha256').update(key).digest('hex') };

test('home profile stays behind the staging gate and never returns a payload', async () => {
  const calls = [];
  const app = { fetch: req => {
    assert.equal(req.headers.has('authorization'), false);
    calls.push(new URL(req.url).pathname);
    return new Response(null, { status: 204 });
  } };
  const request = async (url, options) => rehearsal(new Request(url, options), env, {}, app);
  assert.equal((await request(stage + '/_yv-profile/marker')).status, 401);
  await assert.rejects(profileHome('https://www.yamalverse.com', { key, request }), /origin/);
  await assert.rejects(profileHome(stage, { key: '', request }), /KEY/);
  assert.equal(calls.length, 0);
  const result = await profileHome(stage, { key, request });
  assert.equal(result.dynamic.length, 25);
  assert.ok(result.dynamic.every(s => s.ok));
  assert.equal(new Set(calls.filter((_, i) => i % 5 === 0)).size, 5);
  assert.ok(!JSON.stringify(result).includes(key));
});

test('profile refuses unknown operations and fails closed on changed data or upstream errors', async () => {
  const options = {
    settings: { NEXT_PUBLIC_SUPABASE_URL: 'https://example.invalid' },
    manifest: { archiveMarker: '00000000-0000-4000-8000-000000000000' },
    request: async () => { throw Error(key); },
    asset: async () => new Response(key),
  };
  for (const name of ['marker','schedule','insight','asset','unknown']) {
    const response = await homeProfile(name, options);
    assert.ok(!response.ok);
    assert.equal(response.body, null);
  }
  const request = async () => Response.json([{ revision: '11111111-1111-4111-8111-111111111111' }]);
  assert.equal((await homeProfile('marker', { ...options, request })).status, 409);
  assert.equal((await homeProfile('gate', options)).status, 204);
  const schedule = await homeProfile('schedule', { ...options, request: url =>
    Response.json({ team: { id: url.includes('/83/') ? '83' : '164' }, events: [] }) });
  assert.equal(schedule.status, 204);
  assert.equal(schedule.headers.get('x-yv-schedule-check'), 'parse');
  assert.equal(schedule.body, null);
});
