import test from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';
import Stripe from 'stripe';
import { createStudioBilling } from './studioBilling.ts';
import { billingConfig } from './studioBillingStripe.ts';

const env = {
  STUDIO_BILLING_ENABLED: 'true', STUDIO_STRIPE_SECRET_KEY: 'sk_test_fixture',
  STUDIO_STRIPE_PRICE_ID: 'price_fixture', STUDIO_STRIPE_WEBHOOK_SECRET: 'whsec_fixture',
  NEXT_PUBLIC_SUPABASE_URL: 'http://localhost:54321', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon',
  SUPABASE_SERVICE_ROLE_KEY: 'service',
};
const origin = 'http://localhost:3000';
const endpoint = origin + '/api/studio/billing';
const customer = 'cus_owner';
const user = { id: 'creator', email: 'creator@example.com', email_confirmed_at: '2026-12-01T00:00:00Z',
  user_metadata: { pro: true, customer_id: 'cus_other' } };
const row = { user_id: user.id, customer_id: customer, livemode: false,
  revision: 'revision', verified_until: 0, verified_price: null };
const price = { id: env.STUDIO_STRIPE_PRICE_ID, livemode: false, active: true, type: 'recurring',
  currency: 'usd', unit_amount: 499, billing_scheme: 'per_unit', transform_quantity: null, custom_unit_amount: null,
  recurring: { interval: 'month', interval_count: 1, usage_type: 'licensed', trial_period_days: null } };
const now = Math.floor(Date.now() / 1000);
const item = { price, quantity: 1, current_period_start: now - 40, current_period_end: now + 3600 };
const invoice = { customer, livemode: false, currency: 'usd', amount_paid: 499, status: 'paid' };
const active = { customer, livemode: false, status: 'active', pause_collection: null, trial_end: null,
  collection_method: 'charge_automatically', latest_invoice: invoice, items: { has_more: false, data: [item] } };
const session = { id: 'cs_test_1', mode: 'subscription', customer, livemode: false,
  currency: 'usd', amount_subtotal: 499, status: 'open', metadata: { studio_price: price.id },
  success_url: origin + '/studio', cancel_url: origin + '/studio', url: 'https://checkout.stripe.com/pay/test' };

function request(body?: unknown, headers: Record<string, string> = {}) {
  return new Request(endpoint, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { origin, authorization: 'Bearer valid', 'content-type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

// Exercise both SDKs, including request serialization, PostgREST filters and webhook HMAC verification.
function fixture() {
  const calls: Request[] = [];
  const state: { rows: object[]; subscriptions: object[]; sessions: object[]; user: typeof user;
    price: object; staleWrite: boolean; providerError: boolean; dbError: boolean } = {
    rows: [row], subscriptions: [active], sessions: [],
    user: { ...user }, price: { ...price }, staleWrite: false, providerError: false, dbError: false,
  };
  const transport: typeof fetch = async (url, init) => {
    const req = new Request(url, init);
    calls.push(req);
    const { pathname } = new URL(req.url);
    if (pathname === '/auth/v1/user') {
      if (req.headers.get('authorization') !== 'Bearer valid') return Response.json({ message: 'Expired' }, { status: 401 });
      return Response.json(state.user);
    }
    if (pathname === '/rest/v1/creator_billing') {
      if (state.dbError) return Response.json({ message: user.email }, { status: 400 });
      if (req.method === 'GET') return Response.json(state.rows);
      if (req.method === 'POST') return new Response(null, { status: 201 });
      if (req.headers.get('prefer')?.includes('return=representation')) {
        return state.staleWrite ? Response.json({ code: 'PGRST116', details: '0 rows' }, { status: 406 })
          : Response.json({ customer_id: customer });
      }
      return new Response(null, { status: 204 });
    }
    if (state.providerError) return Response.json({ error: { message: user.email } }, { status: 503 });
    switch (pathname) {
      case '/v1/customers': return Response.json({ id: customer, livemode: false });
      case '/v1/prices/price_fixture': return Response.json(state.price);
      case '/v1/subscriptions': return Response.json({ data: state.subscriptions, has_more: false });
      case '/v1/checkout/sessions': return Response.json(req.method === 'POST' ? session : { data: state.sessions });
      case '/v1/billing_portal/sessions': return Response.json({ customer, livemode: false, url: 'https://billing.stripe.com/test' });
      default: return new Response(null, { status: 404 });
    }
  };
  const stripe = new Stripe(env.STUDIO_STRIPE_SECRET_KEY, { httpClient: Stripe.createFetchHttpClient(transport), maxNetworkRetries: 0 });
  const client = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: transport },
  });
  const billing = createStudioBilling({ config: () => billingConfig(env), stripe: () => stripe, client: () => client });
  return { ...billing, state, calls, stripe };
}

test('claimable Stripe sandbox keys work only in test mode with an isolated database', () => {
  const sandbox = { ...env, STUDIO_STRIPE_SECRET_KEY: 'rkcs_test_fixture' };
  assert.equal(billingConfig(sandbox)?.live, false);
  assert.equal(billingConfig({ ...sandbox, NEXT_PUBLIC_SUPABASE_URL: 'https://live.invalid' }), null);
  assert.equal(billingConfig({ ...sandbox, VERCEL_ENV: 'production' }), null);
  assert.equal(billingConfig({ ...sandbox, VERCEL_ENV: 'production', STUDIO_STRIPE_LIVE: 'true',
    NEXT_PUBLIC_SUPABASE_URL: 'https://live.invalid' }), null);
  for (const key of ['rkcs_live_fixture', 'rkcs_test_', 'pk_test_fixture']) {
    assert.equal(billingConfig({ ...env, STUDIO_STRIPE_SECRET_KEY: key }), null);
  }
});

test('billing is off by default, live needs two flags and production; remote test DB needs explicit selection', async () => {
  const production = { ...env, VERCEL_ENV: 'production', STUDIO_STRIPE_SECRET_KEY: 'sk_live_fixture',
    NEXT_PUBLIC_SUPABASE_URL: 'https://live.invalid' };
  assert.ok(billingConfig(env));
  assert.ok(billingConfig({ ...production, STUDIO_STRIPE_LIVE: 'true' }));
  for (const config of [production, { ...env, STUDIO_BILLING_ENABLED: 'false' },
    { ...env, STUDIO_STRIPE_SECRET_KEY: 'sk_live_fixture', STUDIO_STRIPE_LIVE: 'true' },
    { ...env, VERCEL_ENV: 'production' }, { ...env, NEXT_PUBLIC_SUPABASE_URL: 'https://live.invalid' },
    ...Object.keys(env).map(key => ({ ...env, [key]: '' }))]) {
    assert.equal(billingConfig(config), null);
  }
  const never = () => assert.fail('disabled billing cannot contact a provider');
  const disabled = createStudioBilling({ config: () => null, client: never, stripe: never });
  for (const handle of [disabled.POST, disabled.GET, disabled.webhook]) assert.equal((await handle(request())).status, 503);
});

test('authentication requires a confirmed Supabase user, never query strings, claims or customer input', async () => {
  const { GET, POST, calls, state } = fixture();
  assert.equal((await GET(new Request(endpoint + '?pro=true'))).status, 400);
  assert.equal((await GET(new Request(endpoint))).status, 401);
  assert.equal((await POST(request({ action: 'portal', customer: 'cus_other' }))).status, 400);
  assert.equal((await POST(request({ action: 'checkout' }, { origin: 'https://other.invalid' }))).status, 403);
  assert.equal((await POST(request({ action: 'checkout' }, { origin: 'null', 'sec-fetch-site': 'same-origin' }))).status, 403);
  assert.equal((await POST(request({ action: 'x'.repeat(1200) }))).status, 413);
  assert.equal(calls.length, 0);
  assert.equal((await GET(request(undefined, { authorization: 'Bearer expired' }))).status, 401);
  state.user.email_confirmed_at = '';
  assert.equal((await GET(request())).status, 403);
  state.user.email_confirmed_at = user.email_confirmed_at;
  state.rows = [];
  assert.deepEqual(await (await GET(request())).json(), { pro: false, canManage: false });
  assert.equal((await POST(request({ action: 'portal' }))).status, 409);
  state.rows = [{ ...row, user_id: 'other' }];
  assert.equal((await POST(request({ action: 'portal' }))).status, 503);
  assert.ok(calls.every(r => new URL(r.url).hostname === 'localhost'));
});

test('only an active, owned, paid monthly item grants access; cancellation clips access to its exact second', async () => {
  const { GET, studioMember, state, calls } = fixture();
  state.subscriptions = [{ ...active, cancel_at: now + 30, cancel_at_period_end: true }];
  const result = await GET(request());
  assert.deepEqual(await result.json(), { pro: true, canManage: true });
  assert.match(result.headers.get('cache-control') ?? '', /no-store/);
  const filters = new URL(calls[1].url).searchParams;
  assert.equal(filters.get('user_id'), 'eq.creator');
  assert.equal(filters.get('livemode'), 'eq.false');
  assert.equal(calls[1].headers.get('authorization'), 'Bearer service');
  assert.equal(new URL(calls[2].url).searchParams.get('customer'), customer);
  assert.equal(new URL(calls[3].url).searchParams.get('revision'), 'eq.revision');
  assert.deepEqual(await calls[3].json(), { verified_price: price.id, verified_until: now + 30 });
  for (const invalid of [
    { customer: 'cus_other' }, { livemode: true }, { cancel_at: now }, { trial_end: now + 30 },
    { pause_collection: {} }, { latest_invoice: null }, { latest_invoice: { ...invoice, status: 'open' } },
    { latest_invoice: { ...invoice, customer: 'cus_other' } }, { latest_invoice: { ...invoice, amount_paid: 0 } },
    ...['canceled', 'trialing', 'unpaid', 'paused', 'past_due', 'incomplete'].map(status => ({ status })),
    ...[{ current_period_end: now }, { quantity: 2 }, { price: { ...price, id: 'price_other' } },
      { price: { ...price, unit_amount: 99 } }].map(change => ({ items: { data: [{ ...item, ...change }] } })),
  ]) {
    state.subscriptions = [{ ...active, ...invalid }];
    const member = await studioMember(request());
    assert.ok(!(member instanceof Response));
    assert.equal(member.pro, false, JSON.stringify(invalid));
  }
});

test('cache honors price, expiry and webhook races, provider failures never disclose details', async () => {
  const { GET, state, calls } = fixture();
  const cached = { ...row, verified_price: price.id, verified_until: now + 30 };
  state.rows = [cached];
  assert.deepEqual(await (await GET(request())).json(), { pro: true, canManage: true });
  assert.equal(calls.length, 2);
  state.subscriptions = [];
  for (const invalid of [{ verified_price: 'price_other' }, { verified_until: now }]) {
    state.rows = [{ ...cached, ...invalid }];
    assert.deepEqual(await (await GET(request())).json(), { pro: false, canManage: false });
  }
  state.subscriptions = [active];
  for (const failure of ['staleWrite', 'providerError', 'dbError'] as const) {
    state[failure] = true;
    const result = await GET(request());
    assert.equal(result.status, 503);
    assert.deepEqual(await result.json(), { ok: false });
    state[failure] = false;
  }
});

test('wrong price, interval, quantity scheme, trial and mode fail before a customer or session can be created', async () => {
  const { POST, state, calls } = fixture();
  state.rows = [];
  for (const invalid of [{ currency: 'eur' }, { active: false }, { unit_amount: 500 }, { livemode: true },
    { billing_scheme: 'tiered' }, { recurring: { ...price.recurring, trial_period_days: 7 } },
    { recurring: { ...price.recurring, interval: 'year' } },
    { recurring: { ...price.recurring, interval_count: 2 } }]) {
    state.price = { ...price, ...invalid };
    assert.equal((await POST(request({ action: 'checkout' }))).status, 503);
  }
  assert.ok(calls.every(r => r.method === 'GET'));
});

test('first checkout persists owner before redirect; simultaneous workers use identical Stripe idempotency keys', async () => {
  const { POST, calls, state } = fixture();
  state.rows = [];
  state.subscriptions = [];
  const start = () => POST(request({ action: 'checkout' }));
  const responses = await Promise.all([start(), start()]);
  for (const res of responses) assert.deepEqual(await res.json(), { url: session.url });
  const writes = calls.filter(call => call.method === 'POST');
  const ids = (path: string) => writes.filter(r => r.url.endsWith(path)).map(r => r.headers.get('idempotency-key'));
  for (const path of ['/customers', '/checkout/sessions']) {
    const keys = ids(path);
    assert.ok(keys[0]);
    assert.equal(keys.length, 2);
    assert.equal(keys[0], keys[1]);
  }
  const mapping = writes.find(r => r.url.endsWith('/creator_billing'));
  const checkout = writes.find(r => r.url.endsWith('/checkout/sessions'));
  assert.ok(mapping && checkout && writes.indexOf(mapping) < writes.indexOf(checkout));
  assert.deepEqual(await mapping.json(), { user_id: user.id, customer_id: customer, livemode: false });
  const params = new URLSearchParams(await checkout.text());
  assert.equal(params.get('customer'), customer);
  assert.equal(params.get('line_items[0][price]'), price.id);
  assert.equal(params.get('line_items[0][quantity]'), '1');
  assert.equal(params.get('allowed_payment_method_types[0]'), 'card');
  assert.equal(params.get('success_url'), origin + '/studio');
  assert.equal(params.get('cancel_url'), origin + '/studio');
  assert.doesNotMatch(params.toString(), /trial|user_id|creator|email/);
});

test('resume only the owned open session; existing subscriptions block checkout, portal uses persisted owner', async () => {
  const { POST, state, calls } = fixture();
  const start = () => POST(request({ action: 'checkout' }));
  assert.equal((await start()).status, 409);
  state.subscriptions = [{ ...active, status: 'past_due' }];
  assert.equal((await start()).status, 409);
  state.subscriptions = [];
  for (const invalid of [{ customer: 'cus_other' }, { status: null }, { status: 'complete', subscription: null }]) {
    state.sessions = [{ ...session, ...invalid }];
    assert.equal((await start()).status, 409);
  }
  state.sessions = [session];
  assert.deepEqual(await (await start()).json(), { url: session.url });
  assert.ok(calls.every(r => r.method === 'GET'));
  const result = await POST(request({ action: 'portal' }));
  assert.deepEqual(await result.json(), { url: 'https://billing.stripe.com/test' });
  const params = new URLSearchParams(await calls[calls.length - 1].text());
  assert.equal(params.get('customer'), customer);
  assert.equal(params.get('return_url'), origin + '/studio');
});

test('webhooks: reject tampered, malformed, stale and live events; replay and late events only invalidate', async () => {
  const { webhook, calls, state, stripe } = fixture();
  const secret = env.STUDIO_STRIPE_WEBHOOK_SECRET;
  const event = { id: 'evt_cancel', object: 'event', type: 'customer.subscription.deleted',
    livemode: false, data: { object: { customer } } };
  function signed(body: object, timestamp = Math.floor(Date.now() / 1000)) {
    const payload = JSON.stringify(body);
    const signature = stripe.webhooks.generateTestHeaderString({ payload, secret, timestamp });
    return new Request(origin + '/api/studio/webhook', {
      method: 'POST', headers: { 'stripe-signature': signature }, body: payload,
    });
  }
  const broken = signed(event);
  broken.headers.set('stripe-signature', 'invalid');
  for (const bad of [broken, signed(event, now - 600), signed({ ...event, livemode: true }),
    signed({ ...event, data: {} }), signed({})]) assert.equal((await webhook(bad)).status, 400);
  assert.equal(calls.length, 0);
  for (const delivery of [event, event, { ...event, id: 'evt_earlier', type: 'customer.subscription.created' }]) {
    assert.equal((await webhook(signed(delivery))).status, 200);
    const query: Request = calls[calls.length - 1];
    const filters = new URL(query.url).searchParams;
    assert.equal(query.method, 'PATCH');
    assert.equal(filters.get('customer_id'), 'eq.' + customer);
    assert.equal(filters.get('livemode'), 'eq.false');
    assert.equal(filters.get('last_event_id'), 'neq.' + delivery.id);
    const update = await query.json();
    assert.equal(update.last_event_id, delivery.id);
    assert.equal(update.verified_price, null);
    assert.equal(update.verified_until, 0);
  }
  state.dbError = true;
  assert.equal((await webhook(signed(event))).status, 503);
});
