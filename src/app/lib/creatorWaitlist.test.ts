import test from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';
import { createWaitlistHandler } from './creatorWaitlist.ts';
import { SITE_ORIGIN } from './siteOrigin.ts';

const input = { email: 'Test+Fan@Example.Com ', consent: true, website: '' };
function request(body: unknown = input, headers: Record<string, string> = {}) {
  return new Request(SITE_ORIGIN + '/api/studio/waitlist', {
    method: 'POST',
    headers: { origin: SITE_ORIGIN, 'content-type': 'application/json; charset=UTF-8', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

function withTransport(transport: typeof fetch) {
  const client = createClient('https://local.invalid', 'test-key', {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: transport },
  });
  return createWaitlistHandler(() => client);
}

test('a repeated signup uses one canonical key and never overwrites or exposes the first opt-in', async () => {
  const sent: Request[] = [];
  const post = withTransport(async (url, init) => {
    sent.push(new Request(url, init));
    return new Response(null, { status: sent.length === 1 ? 201 : 200 });
  });
  for (const email of [input.email, 'test+fan@example.com']) {
    const response = await post(request({ ...input, email }));
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await response.json(), { ok: true });
  }
  assert.equal(sent.length, 2);
  for (const call of sent) {
    assert.equal(call.method, 'POST');
    assert.equal(call.url, 'https://local.invalid/rest/v1/creator_waitlist?on_conflict=email');
    assert.equal(call.headers.get('prefer'), 'resolution=ignore-duplicates');
    assert.deepEqual(await call.json(), { email: 'test+fan@example.com' });
  }
});

test('rejects cross-origin requests, malformed JSON, oversized input and any extra fields before storage', async () => {
  const never = () => assert.fail('No Supabase client should be created');
  const reject = async (req: Request, status: number) => {
    const res = await createWaitlistHandler(never)(req);
    assert.equal(res.status, status);
    assert.deepEqual(await res.json(), { ok: false });
  };
  const missing = request();
  missing.headers.delete('origin');
  await reject(missing, 403);
  await reject(request(input, { origin: 'https://example.com' }), 403);
  await reject(request(input, { 'sec-fetch-site': 'cross-site' }), 403);
  await reject(request(input, { 'content-type': 'text/plain' }), 415);
  await reject(request(input, { 'content-length': '1025' }), 413);
  await reject(request('ü'.repeat(513), { 'content-length': '8' }), 413);
  for (const invalid of ['{', null, [], {}, { ...input, website: 'bot' }, { ...input, phone: 'extra' },
    { ...input, consent: 'true' }, { ...input, consent: false }, { consent: true, email: input.email }]) {
    await reject(request(invalid), 400);
  }
  for (const email of ['', 1, 'invalid', 'a..b@example.com', 'a@domain', 'a@b.c', 'a@-host.com', 'a@b@c.com',
    'a b@example.com', 'a@exam\nple.com', 'z'.repeat(65) + '@example.com', 'a@' + 'long.'.repeat(52) + 'com']) {
    await reject(request({ ...input, email }), 400);
  }
});

test('Next normalizes loopback URLs, but local origin must still match the original host and port', async () => {
  const post = withTransport(async () => new Response(null, { status: 201 }));
  const local = (origin: string) => new Request('http://localhost:3000/api/studio/waitlist', {
    method: 'POST', body: JSON.stringify(input),
    headers: { host: '127.0.0.1:3000', origin, 'content-type': 'application/json' },
  });
  assert.equal((await post(local('http://127.0.0.1:3000'))).status, process.env.VERCEL_ENV === 'production' ? 403 : 200);
  assert.equal((await post(local('http://127.0.0.1:3001'))).status, 403);
  assert.equal((await post(local('http://localhost:3000'))).status, 403);
});

test('database rejection, network loss and missing configuration fail closed without echoing request data', async () => {
  for (const post of [
    withTransport(async () => Response.json({ message: input.email }, { status: 400 })),
    withTransport(async () => { throw Error(input.email); }),
    createWaitlistHandler(() => { throw Error(input.email); }),
  ]) {
    const res = await post(request());
    assert.equal(res.status, 503);
    assert.deepEqual(await res.json(), { ok: false });
  }
});

test('repeated requests from one address get a bounded retry response without blocking another address', async t => {
  const clock = t.mock.method(Date, 'now', () => 60_000);
  const post = withTransport(async () => new Response(null, { status: 201 }));
  for (let i = 0; i < 5; i++) assert.equal((await post(request())).status, 200);
  const limited = await post(request());
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get('retry-after'), '60');
  assert.equal((await post(request(input, { 'x-real-ip': '192.0.2.1' }))).status, 200);
  clock.mock.mockImplementation(() => 120_000);
  assert.equal((await post(request())).status, 200);
});
