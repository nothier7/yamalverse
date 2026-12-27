import assert from 'node:assert/strict';
import test from 'node:test';
import { studioShell } from '../src/app/studio/shell.ts';

const baseline = {
  snapshot: 'public', enabled: false, automatic: false,
  initial: { locale: 'en', rival: 'both', mode: 'games', stat: 'ga', team: 'all', at: null },
};

test('the default Studio snapshot needs no private configuration or credentials', () => {
  // Fail if the public build starts consulting account or billing secrets.
  const env = {
    get STUDIO_STRIPE_SECRET_KEY() { throw new Error('Unexpected Stripe configuration read'); },
    get SUPABASE_SERVICE_ROLE_KEY() { throw new Error('Unexpected service configuration read'); },
  };
  assert.deepEqual(studioShell({}, env), baseline);
  assert.deepEqual(studioShell({}, { STUDIO_BILLING_ENABLED: 'true' }), { ...baseline, snapshot: undefined });
  assert.deepEqual(studioShell({}, { STUDIO_PACK_DOWNLOADS_ENABLED: 'true' }),
    { ...baseline, snapshot: undefined, automatic: true });
});

test('Studio keeps project links dynamic and drops identity, entitlement and branding data', () => {
  const query = { locale: 'es', rival: 'messi', mode: 'age', team: 'club', stat: 'goals', at: '123',
    pro: 'true', email: 'person@example.com', logo: 'private', automatic: 'true' };
  assert.deepEqual(studioShell(query, {}), {
    ...baseline, snapshot: undefined,
    initial: { locale: 'es', rival: 'messi', mode: 'age', team: 'club', stat: 'goals', at: 123 },
  });
  for (const extra of [{ unknown: '' }, { rival: ['messi', 'ronaldo'] }, { locale: 'en' }]) {
    assert.deepEqual(studioShell(extra, {}), { ...baseline, snapshot: undefined });
  }
});

test('configured Vercel and Cloudflare shells expose only validated feature booleans and a project', () => {
  const sandbox = {
    STUDIO_BILLING_ENABLED: 'true', STUDIO_STRIPE_SECRET_KEY: 'sk_test_fixture',
    STUDIO_STRIPE_PRICE_ID: 'price_fixture', STUDIO_STRIPE_WEBHOOK_SECRET: 'whsec_fixture',
    NEXT_PUBLIC_SUPABASE_URL: 'https://sandbox.invalid', STUDIO_TEST_SUPABASE_URL: 'https://sandbox.invalid',
    NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon', SUPABASE_SERVICE_ROLE_KEY: 'service',
  };
  const live = { ...sandbox, STUDIO_STRIPE_LIVE: 'true', STUDIO_STRIPE_SECRET_KEY: 'sk_live_fixture',
    NEXT_PUBLIC_SUPABASE_URL: 'https://production.invalid', STUDIO_PACK_DOWNLOADS_ENABLED: 'true' };
  const cf = { NEXT_PUBLIC_HOSTING_PLATFORM: 'cloudflare' };
  const dynamic = { ...baseline, snapshot: undefined };
  for (const host of [{ VERCEL_ENV: 'production' }, { ...cf, YV_ENVIRONMENT: 'production' }]) {
    assert.deepEqual(studioShell({}, { ...host, ...live }), { ...dynamic, enabled: true, automatic: true });
    assert.deepEqual(studioShell({}, { ...host, ...sandbox }), dynamic);
  }
  for (const host of [{ VERCEL_ENV: 'preview' }, { ...cf, YV_ENVIRONMENT: 'staging' }]) {
    assert.deepEqual(studioShell({}, { ...host, ...sandbox }), { ...dynamic, enabled: true });
    assert.deepEqual(studioShell({}, { ...host, ...live }), { ...dynamic, automatic: true });
  }
});
