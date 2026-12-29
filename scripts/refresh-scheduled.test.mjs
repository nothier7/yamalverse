import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { legacyRefreshEnabled, refreshCache } from '../src/app/lib/cronRefresh.ts';
import { checkScheduledRefresh, refreshFailureMessage, runScheduledRefresh } from './refresh-scheduled.mjs';

function fixture(t) {
  const original = process.env;
  process.env = {
    GITHUB_ACTIONS: 'true', GITHUB_REF: 'refs/heads/main', RUN_REFRESH_JOBS_IN_ACTIONS: 'true',
    NEXT_PUBLIC_HOSTING_PLATFORM: 'cloudflare', YV_ENVIRONMENT: 'production',
    NEXT_PUBLIC_SUPABASE_URL: 'https://test.supabase.co/', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon',
    SUPABASE_SERVICE_ROLE_KEY: 'service', CRON_SECRET: 'cron', OPENAI_API_KEY: 'test-key',
    PITCHAPI_KEY: 'pk_live_1234567890123456',
  };
  t.after(() => { process.env = original; });
  t.mock.method(console, 'info', () => {});
  t.mock.method(console, 'warn', () => {});
  const events = [];
  const cache = {
    revalidatePath: path => events.push(['path', path]),
    revalidateTag: (tag, options) => events.push(['tag', tag, options]),
  };
  const transport = t.mock.method(globalThis, 'fetch', async (url, init) => {
    const request = new Request(url, init);
    assert.equal(request.method, 'POST');
    assert.equal(request.redirect, 'error');
    assert.equal(request.body, null);
    assert.equal(url.origin + url.pathname, 'https://www.yamalverse.com/api/cron/revalidate');
    assert.deepEqual([...request.headers], [['authorization', 'Bearer cron'], ['x-refresh-project', 'https://test.supabase.co']]);
    events.push(url.searchParams.get('phase'));
    return refreshCache(request, cache);
  });
  return { events, cache, transport };
}

test('only the two named surfaces can be invalidated; no legacy processing on Workers', t => {
  const { cache, events } = fixture(t);
  process.env.VERCEL = '1';
  assert.equal(legacyRefreshEnabled(), false);
  const post = (params, secret = 'cron', project = 'https://test.supabase.co') => refreshCache(
    new Request('https://local.invalid/?' + params, {
      method: 'POST', headers: { authorization: 'Bearer ' + secret, 'x-refresh-project': project },
    }), cache
  );
  const params = 'target=home-insight&phase=publish';
  assert.equal(post(params, 'wrong').status, 401);
  assert.equal(post(params, 'cron', 'https://other.supabase.co').status, 409);
  assert.equal(post('target=/&phase=publish').status, 400);
  assert.equal(post('target=home-insight').status, 400);
  process.env.YV_ENVIRONMENT = 'preview';
  assert.equal(post(params).status, 403);
  delete process.env.CRON_SECRET;
  assert.equal(post(params, 'undefined').status, 401);
  assert.deepEqual(events, []);
  delete process.env.NEXT_PUBLIC_HOSTING_PLATFORM;
  process.env.VERCEL_ENV = 'preview';
  assert.equal(legacyRefreshEnabled(), false);
  process.env.VERCEL_ENV = 'production';
  assert.equal(legacyRefreshEnabled(), true);
  delete process.env.VERCEL;
  assert.equal(legacyRefreshEnabled(), false);
});

test('runner cutover check uses both production preflights without invalidating or publishing', async t => {
  const { events } = fixture(t);
  await checkScheduledRefresh('top-right');
  await checkScheduledRefresh('home-insight');
  delete process.env.OPENAI_API_KEY;
  await assert.rejects(checkScheduledRefresh('home-insight'), /OPENAI_API_KEY/);
  assert.deepEqual(events, ['check', 'check']);
});

test('invalid configuration or failed preflight stops before provider or database work', async t => {
  const { transport } = fixture(t);
  const generate = t.mock.fn();
  for (const [name, value] of Object.entries({
    GITHUB_REF: 'refs/heads/feature', RUN_REFRESH_JOBS_IN_ACTIONS: 'false',
    OPENAI_API_KEY: '', SUPABASE_SERVICE_ROLE_KEY: '', NEXT_PUBLIC_SUPABASE_URL: 'https://wrong.invalid',
  })) {
    const original = process.env[name];
    process.env[name] = value;
    await assert.rejects(runScheduledRefresh('home-insight', { generate }));
    process.env[name] = original;
  }
  assert.equal(transport.mock.callCount(), 0);
  transport.mock.mockImplementation(async () => Response.json({ ok: true, target: 'top-right', revalidated: false }));
  await assert.rejects(runScheduledRefresh('home-insight', { generate }), /preflight/);
  assert.equal(generate.mock.callCount(), 0);
});

test('publish exactly once, after generation, and do not regenerate on cache failure', async t => {
  const { events, transport } = fixture(t);
  const generate = async () => {
    events.push('generate');
    return { insight: { id: 'example', generated_at: '2026-12-20' }, sourceCount: 2, attemptCount: 1 };
  };
  await runScheduledRefresh('home-insight', { generate });
  assert.deepEqual(events, ['check', 'generate', 'publish', ['path', '/']]);
  events.length = 0;
  transport.mock.mockImplementationOnce(async () => Response.json({ ok: true }), 3);
  await assert.rejects(runScheduledRefresh('home-insight', { generate }), /Retry revalidation only/);
  assert.deepEqual(events, ['check', 'generate']);
  events.length = 0;
  await assert.rejects(runScheduledRefresh('home-insight', { generate: async () => { throw Error('offline'); } }), /offline/);
  assert.deepEqual(events, ['check']);
});

test('provider failure stores a private error without the response body or cache invalidation', async t => {
  const { events, transport } = fixture(t);
  transport.mock.mockImplementationOnce(async (url, init) => {
    assert.equal(url, 'https://api.openai.com/v1/responses');
    assert.equal(init.redirect, 'error');
    events.push('provider');
    return Response.json({ error: 'sensitive provider detail' }, { status: 502 });
  }, 1);
  transport.mock.mockImplementationOnce(async (url, init) => {
    const request = new Request(url, init);
    assert.equal(request.url, 'https://test.supabase.co/rest/v1/ai_insights');
    assert.equal(request.method, 'POST');
    const record = await request.json();
    events.push([record.status, record.error_message]);
    return new Response(null, { status: 201 });
  }, 2);
  await assert.rejects(runScheduledRefresh('home-insight'), /OpenAI generation failed: 502$/);
  assert.deepEqual(events, ['check', 'provider', ['error', 'OpenAI generation failed: 502']]);
});

test('a provider 429 records a safe actionable cause, never retries, and leaves the last publication alone', async t => {
  const { events, transport } = fixture(t);
  const secret = 'sk-test-sensitive\n::error::unsafe';
  for (const [details, hint] of [
    [{ code: 'insufficient_quota' }, /quota/i],
    [{ code: 'credit_balance_exhausted', type: 'rate_limit_error' }, /credit balance/i],
    [{ code: 'organization_spend_limit_exceeded' }, /organization spend limit/i],
    [{ code: 'api_key_spend_limit_exceeded' }, /key spend limit/i],
    [{ type: 'rate_limit_error' }, /rate limit/i],
    [{ code: 'rate_limit_exceeded' }, /rate limit/i],
    [{ code: secret, type: secret }, /unclassified/i],
    [null, /unclassified/i],
  ]) {
    events.length = 0;
    const next = transport.mock.callCount();
    transport.mock.mockImplementationOnce(async () => {
      events.push('provider');
      return new Response(details ? JSON.stringify({ error: { ...details, message: secret } }) : secret,
        { status: 429, headers: { 'retry-after': 'private' } });
    }, next + 1);
    transport.mock.mockImplementationOnce(async (url, init) => {
      const record = await new Request(url, init).json();
      events.push([record.status, record.error_message]);
      return new Response(null, { status: 201 });
    }, next + 2);
    await assert.rejects(runScheduledRefresh('home-insight'), error => {
      assert.match(error.message, /OpenAI generation failed: 429/);
      assert.match(error.message, hint);
      assert.doesNotMatch(error.message, /sk-test|::error::|private/);
      assert.equal(refreshFailureMessage(error), error.message);
      assert.deepEqual(events, ['check', 'provider', ['error', error.message]]);
      return true;
    });
  }
  assert.equal(refreshFailureMessage(Error(secret)), 'Scheduled refresh failed before revalidation.');
});

test('Top Right resumes partial runs, syncs passing once and expires only the completed snapshot', async t => {
  const { events } = fixture(t);
  const reports = [{ updated: 0, remaining: 3, failed: 1 }, { updated: 2, remaining: 1 }, { updated: 1, remaining: 0 }];
  const jobs = {
    refresh: async () => { events.push('pass'); return reports.shift(); },
    sync: async () => { events.push('sync'); return { deferred: true }; },
    delay: async ms => events.push(ms),
  };
  await runScheduledRefresh('top-right', jobs);
  assert.deepEqual(events, ['check', 'pass', 10000, 'pass', 'pass', 'sync', 'publish', ['tag', 'top-right', { expire: 0 }]]);
  events.length = 0;
  reports.push(...Array(3).fill({ updated: 1, remaining: 1 }));
  await assert.rejects(runScheduledRefresh('top-right', jobs), /incomplete/);
  assert.deepEqual(events, ['check', 'pass', 'pass', 'pass']);
});

test('each workflow selects exactly one execution mode on main and scopes credentials to the runner step', async () => {
  for (const [file, target] of [['top-right', 'top-right'], ['ai-insight', 'home-insight']]) {
    const yaml = await readFile(new URL('../.github/workflows/refresh-' + file + '.yml', import.meta.url), 'utf8');
    const [runner, legacy] = yaml.split('  legacy-vercel:');
    assert.ok(runner.includes("github.ref == 'refs/heads/main' && vars.RUN_REFRESH_JOBS_IN_ACTIONS != ''"));
    assert.ok(legacy.includes("github.ref == 'refs/heads/main' && vars.RUN_REFRESH_JOBS_IN_ACTIONS == ''"));
    assert.ok(runner.includes('scripts/refresh-scheduled.mjs ' + target));
    assert.match(runner, /!github.ref_protected[^]*exit 1[^]*actions\/checkout@/);
    assert.ok(runner.includes("github.repository == 'nothier7/yamalverse'"));
    assert.match(runner, /npm ci --omit=dev --ignore-scripts/);
    assert.ok(runner.indexOf('npm ci') < runner.indexOf('secrets.'));
    assert.match(runner, /secrets\.SUPABASE_SERVICE_ROLE_KEY/);
    assert.doesNotMatch(legacy, /SUPABASE_SERVICE_ROLE_KEY|OPENAI_API_KEY/);
  }
});

test('cutover preflight only checks both jobs, the public projection and the archive on protected main', async () => {
  const yaml = await readFile(new URL('../.github/workflows/runner-preflight.yml', import.meta.url), 'utf8');
  assert.match(yaml, /on: workflow_dispatch/);
  assert.match(yaml, /github.ref == 'refs\/heads\/main'[^]*!github.ref_protected[^]*exit 1[^]*actions\/checkout@/);
  assert.deepEqual([...yaml.matchAll(/scripts\/refresh-scheduled\.mjs (.*)/g)].map(m => m[1]),
    ['home-insight --check', 'top-right --check']);
  assert.match(yaml, /prepare-pitch.mjs export[^]*await snapshot\(process.env\)/);
  assert.doesNotMatch(yaml, /schedule:|actions\/cache|contents: write|workflow_call:|wrangler/);
});
