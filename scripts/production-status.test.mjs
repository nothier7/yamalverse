import assert from 'node:assert/strict';
import { devNull } from 'node:os';
import test from 'node:test';
import { productionStatus } from './production-status.mjs';
import { productionWorker } from './production-worker.mjs';

const sha = 'b'.repeat(40), digest = 'a'.repeat(64);
const version = '12345678-1234-1234-1234-123456789abc';
const account = 'c'.repeat(32);
const secret = 'private-token-not-for-output';

function fixture() {
  const worker = {
    name: productionWorker, references: { domains: [] },
    subdomain: { enabled: false, previews_enabled: false },
    observability: {
      enabled: false, head_sampling_rate: 1, redact_query_string: true,
      logs: { enabled: true, invocation_logs: true, head_sampling_rate: 0.01, persist: true },
      traces: { enabled: false },
    },
  };
  const details = {
    id: version, annotations: { 'workers/message': 'yv:' + sha + ':' + digest },
    resources: {
      script_runtime: { limits: { cpu_ms: 2000 } },
      bindings: [
        { name: 'CRON_SECRET', type: 'secret_text', text: secret },
        { name: 'SUPABASE_SERVICE_ROLE_KEY', type: 'secret_text' },
        { name: 'ASSETS', type: 'assets' },
        { name: 'YV_ENVIRONMENT', type: 'plain_text', text: 'production' },
        { name: 'WORKER_SELF_REFERENCE', type: 'service', service: productionWorker, environment: 'production' },
      ],
    },
  };
  const scheduled = { schedules: [] };
  const active = { version_id: version, percentage: 100 };
  const final = { ...active };
  const deployment = v => ({ deployments: [{ versions: [v] }] });
  const script = 'scripts/' + productionWorker + '/';
  const responses = [
    [script + 'deployments', deployment(active)],
    [script + 'versions/' + version, details],
    ['workers/' + productionWorker, worker],
    [script + 'schedules', scheduled],
    [script + 'deployments', deployment(final)],
  ];
  const options = {
    env: { PATH: 'path', HOME: 'user', CLOUDFLARE_API_TOKEN: secret },
    run(bin, args, config) {
      assert.equal(bin, 'node_modules/.bin/wrangler');
      assert.deepEqual(args.slice(-3), ['--json', '--env-file', devNull]);
      assert.ok(!JSON.stringify(config).includes(secret));
      assert.equal(config.env.CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV, 'false');
      if (args[0] === 'whoami') return JSON.stringify({ loggedIn: true, accounts: [{ id: account }] });
      assert.deepEqual(args.slice(0, 2), ['auth', 'token']);
      return JSON.stringify({ token: secret, type: 'oauth' });
    },
    request(url, init) {
      const [path, result] = responses.shift();
      assert.equal(url, 'https://api.cloudflare.com/client/v4/accounts/' + account + '/workers/' + path);
      assert.equal(init.method, 'GET');
      assert.equal(init.redirect, 'error');
      assert.equal(init.headers.authorization, 'Bearer ' + secret);
      return Response.json({ success: true, result });
    },
  };
  return { options, active, final, scheduled, worker, details, responses };
}

test('read-only status pins code and data without disclosing binding values or guessing routes', async () => {
  const f = fixture();
  const status = await productionStatus([sha, digest], f.options);
  assert.equal(f.responses.length, 0);
  assert.deepEqual(status, { worker: productionWorker, sha, digest, version, percentage: 100, cpuMs: 2000,
    logSample: 0.01, queryRedaction: true, tracing: false, workersDev: false, previews: false,
    schedules: 0, domains: 0, routes: 'not exposed; verify separately' });
});

test('status accepts only the reviewed replica when the deployed version has D1', async () => {
  const f = fixture();
  f.details.resources.bindings.push({
    name: 'YV_PUBLIC_DB', type: 'd1', id: '52bab647-37ab-4360-8cf3-79d2598e3ca4',
  });
  assert.equal((await productionStatus([sha, digest], f.options)).version, version);
  const wrong = fixture();
  wrong.details.resources.bindings.push({ name: 'YV_PUBLIC_DB', type: 'd1', id: version });
  await assert.rejects(productionStatus([sha, digest], wrong.options));
});

test('require explicit pins and local execution before touching Wrangler', async () => {
  let calls = 0;
  const run = () => { calls++; };
  for (const args of [[], [sha], ['main', digest], [sha, 'x'.repeat(64)], [sha, digest, 'extra']]) {
    await assert.rejects(productionStatus(args, { env: {}, run }), /Usage/);
  }
  for (const env of [{ CI: 'true' }, { GITHUB_ACTIONS: 'true' }]) {
    await assert.rejects(productionStatus([sha, digest], { env, run }), /CI/);
  }
  assert.equal(calls, 0);
});

test('reject changed deployment, misbound Worker, public exposure or observability drift', async () => {
  for (const edit of [
    f => { f.active.percentage = 50; },
    f => { f.final.version_id = version.replace('1', 'f'); },
    f => { f.final.percentage = 99; },
    f => { f.details.annotations['workers/message'] += 'x'; },
    f => { f.details.resources.bindings.pop(); },
    f => { f.worker.name = 'another'; },
    f => { f.worker.subdomain.enabled = true; },
    f => { f.worker.subdomain.previews_enabled = true; },
    f => { f.worker.references.domains.push({}); },
    f => { delete f.worker.references; },
    f => { f.worker.references.routes = [{}]; },
    f => { f.worker.routes = [{}]; },
    f => { f.scheduled.schedules.push({}); },
    f => { f.worker.observability.logs.head_sampling_rate = 1; },
    f => { f.worker.observability.logs.invocation_logs = false; },
    f => { f.worker.observability.traces.enabled = true; },
    f => { delete f.worker.observability.redact_query_string; },
  ]) {
    const f = fixture();
    edit(f);
    await assert.rejects(productionStatus([sha, digest], f.options), /Unable to confirm/);
  }
});

test('reject account drift, provider errors and CLI errors without echoing credentials', async () => {
  const fail = () => { throw new Error(secret); };
  for (const overrides of [{ run: fail }, { request: fail },
    { request: () => Response.json({ success: false, errors: [secret] }) },
    { env: { CLOUDFLARE_ACCOUNT_ID: 'd'.repeat(32) } }]) {
    await assert.rejects(productionStatus([sha, digest], { ...fixture().options, ...overrides }),
      error => error.message.startsWith('Unable to confirm') && !error.message.includes(secret));
  }
});
