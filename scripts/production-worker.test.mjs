import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  checkedWorkerVersion, cloudflareRelease, productionWorker, promoteVersion, releaseContext, verifyProductionConfig,
} from './production-worker.mjs';

const read = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
const config = read('wrangler.production.jsonc');
const reject = override => assert.throws(
  () => verifyProductionConfig({ ...config, ...override }), /Unsafe production Worker configuration/,
);

test('production uses the checked app and assets under a separate Worker identity', () => {
  const local = read('wrangler.jsonc');
  const staging = read('wrangler.staging.jsonc');
  verifyProductionConfig(config);
  assert.equal(config.name, productionWorker);
  assert.equal(config.minify, true);
  assert.equal(staging.minify, config.minify);
  assert.equal(local.minify, config.minify);
  reject({ minify: false });
  for (const other of [local, staging]) {
    assert.notEqual(config.name, other.name);
    assert.throws(() => verifyProductionConfig(other), /Unsafe production/);
    reject({ name: other.name, services: other.services });
    reject({ services: other.services });
  }
  for (const key of ['main', 'assets', 'compatibility_date', 'compatibility_flags']) {
    assert.deepEqual(config[key], local[key]);
  }
  reject({ main: staging.main });
  reject({ assets: { ...config.assets, run_worker_first: false } });
  reject({ assets: { ...config.assets, directory: '.' } });
  reject({ compatibility_flags: [] });
});

test('production has no public routing, schedules, account overrides or additional bindings', () => {
  for (const key of ['preview_urls', 'workers_dev']) {
    assert.equal(config[key], false);
    reject({ [key]: true });
    const incomplete = { ...config };
    delete incomplete[key];
    assert.throws(() => verifyProductionConfig(incomplete), /Unsafe production/);
  }
  for (const override of [
    { route: 'example.org/*' }, { routes: [{ pattern: 'example.org', custom_domain: true }] },
    { env: { production: { workers_dev: true } } }, { triggers: { crons: ['* * * * *'] } },
    { account_id: 'other' }, { build: { command: 'example' } }, { r2_buckets: [] },
    { services: [...config.services, { binding: 'OTHER', service: 'another-worker' }] },
  ]) reject(override);
});

test('production fails closed on credential overrides without logging their values', () => {
  assert.deepEqual(config.vars, { YV_ENVIRONMENT: 'production' });
  assert.throws(() => verifyProductionConfig({
    ...config, vars: { ...config.vars, CRON_SECRET: 'example-sensitive-value' },
  }), error => /Unsafe production/.test(error.message) && !error.message.includes('example-sensitive-value'));
  for (const name of ['.dev.vars', '.dev.vars.production', '.DEV.VARS.local']) {
    assert.throws(() => verifyProductionConfig(config, [name]), /local Wrangler credentials/);
  }
});

test('production pins the paid CPU ceiling and limits observability', () => {
  assert.equal(config.limits.cpu_ms, 2000);
  reject({ limits: { cpu_ms: 30000 } });
  reject({ upload_source_maps: true });
  const { observability } = config;
  reject({ observability: { ...observability, redact_query_string: false } });
  reject({ observability: { ...observability, traces: { enabled: true } } });
  reject({ observability: { ...observability, logs: { ...observability.logs, head_sampling_rate: 1 } } });
});

const publicBuild = { NEXT_PUBLIC_CF_WEB_ANALYTICS_TOKEN: 'a'.repeat(32) };
const env = {
  ...publicBuild, GITHUB_ACTIONS: 'true', GITHUB_REPOSITORY: 'nothier7/yamalverse',
  GITHUB_REF_PROTECTED: 'true', GITHUB_REF: 'refs/heads/main', GITHUB_EVENT_NAME: 'workflow_run',
  CF_AUTO_PRODUCTION: 'true', PUBLISH_PITCH_REVISION: 'true', GH_TOKEN: 'example-gh',
  GITHUB_SHA: 'b'.repeat(40), CF_APPROVED_SHA: 'c'.repeat(40), YV_EXPECTED_DIGEST: 'd'.repeat(64),
  CLOUDFLARE_ACCOUNT_ID: 'e'.repeat(32), CLOUDFLARE_API_TOKEN: 'example-api',
};
const message = 'yv:' + env.GITHUB_SHA + ':' + env.YV_EXPECTED_DIGEST;
const original = '00000000-1111-2222-3333-444444444444';
const candidate = '11111111-2222-3333-4444-555555555555';
const other = '22222222-3333-4444-5555-666666666666';

test('production identity requires every guard and matches the public analytics build', () => {
  assert.equal(releaseContext(env, publicBuild), message);
  assert.equal(releaseContext({ ...env, GITHUB_EVENT_NAME: 'workflow_dispatch' }, publicBuild), message);
  for (const key of Object.keys(env)) {
    assert.throws(() => releaseContext({ ...env, [key]: '' }, publicBuild), /approved/);
  }
  for (const override of [
    { GITHUB_REF_PROTECTED: 'false' }, { GITHUB_REF: 'refs/tags/main' }, { GITHUB_REPOSITORY: 'owner/fork' },
    { GITHUB_EVENT_NAME: 'pull_request' }, { CF_AUTO_PRODUCTION: 'false' }, { CF_APPROVED_SHA: 'main' },
    { CLOUDFLARE_ACCOUNT_ID: '../other' }, { YV_EXPECTED_DIGEST: 'unknown' },
  ]) assert.throws(() => releaseContext({ ...env, ...override }, publicBuild), /approved/);
  assert.throws(() => releaseContext(env, { NEXT_PUBLIC_CF_WEB_ANALYTICS_TOKEN: 'f'.repeat(32) }), /approved/);
});

function version(id) {
  return {
    id, annotations: { 'workers/message': id === candidate ? message : 'previous' },
    resources: {
      script_runtime: { limits: { cpu_ms: 2000 } },
      bindings: [
        { name: 'ASSETS', type: 'assets' },
        { name: 'WORKER_SELF_REFERENCE', type: 'service', service: productionWorker, environment: 'production' },
        { name: 'YV_ENVIRONMENT', type: 'plain_text', text: 'production' },
        { name: 'CRON_SECRET', type: 'secret_text' },
        { name: 'SUPABASE_SERVICE_ROLE_KEY', type: 'secret_text' },
      ],
    },
  };
}

test('reject wrong version, wrong worker, nonproduction bindings, missing secrets and CPU drift', () => {
  assert.equal(checkedWorkerVersion(version(candidate), candidate), message);
  for (const change of [
    v => { v.id = original; },
    v => { v.resources.script_runtime.limits.cpu_ms = 30_000; },
    v => v.resources.bindings.pop(),
    v => v.resources.bindings.push({ name: 'STAGING', type: 'secret_text' }),
    v => { v.resources.bindings[1].service = 'another-worker'; },
    v => { v.resources.bindings[1].environment = 'preview'; },
    v => { v.resources.bindings[2].text = 'staging'; },
    v => { v.resources.bindings[3].type = 'plain_text'; },
  ]) {
    const v = version(candidate);
    change(v);
    assert.throws(() => checkedWorkerVersion(v, candidate), /bindings/);
  }
});

function simulation() {
  const state = { active: original, validations: 0, commands: [] };
  return {
    state,
    verify() { state.validations++; },
    readActive: () => state.active,
    readVersion: id => deployed(version(id)),
    run(args) {
      state.commands.push(args);
      if (args[0] === 'upload') return 'Uploaded successfully\nWorker Version ID: ' + candidate + '\n';
      state.active = candidate;
    },
  };
}

function deployed(v) {
  if (v.id === candidate) v.resources.bindings.push({ name: 'YV_PUBLIC_DB', type: 'd1', id: config.d1_databases[0].database_id });
  return v;
}

test('production requires the reviewed D1 database on upload and accepts the previous non-D1 baseline', async () => {
  for (const id of [null, original]) {
    const api = simulation();
    api.readVersion = key => {
      const v = version(key);
      if (id) v.resources.bindings.push({ name: 'YV_PUBLIC_DB', type: 'd1', id });
      return v;
    };
    await assert.rejects(promoteVersion(api, message), /D1 bindings/);
    assert.equal(api.state.active, original);
  }
  reject({ d1_databases: [] });
  reject({ d1_databases: [{ ...config.d1_databases[0], database_id: original }] });
});

test('upload, recheck, activate the verified version only and skip a retry after a lost response', async () => {
  const api = simulation();
  assert.equal(await promoteVersion(api, message), 'deployed');
  assert.equal(api.state.validations, 2);
  const phases = [];
  assert.equal(await promoteVersion({ ...api, health: phase => phases.push(phase) }, message), 'unchanged');
  assert.deepEqual(phases, ['unchanged']);
  assert.deepEqual(api.state.commands, [
    ['upload', '--strict', '--message', message],
    ['deploy', candidate + '@100%', '--yes', '--message', message],
  ]);
  const interrupted = simulation();
  let reads = 0;
  await assert.rejects(promoteVersion({ ...interrupted, readActive() {
    if (++reads === 3) throw Error('lost response');
    return interrupted.state.active;
  } }, message), /lost response/);
  assert.equal(await promoteVersion(interrupted, message), 'unchanged');
  assert.equal(interrupted.state.commands.length, 2);
});

test('a stale build, unverifiable upload or concurrent deployment cannot switch traffic', async () => {
  for (const issue of ['stale', 'concurrent', 'mismatch', 'bad output']) {
    const api = simulation();
    const { run, state } = api;
    api.run = args => {
      const result = run(args);
      if (issue === 'concurrent') state.active = other;
      return issue === 'bad output' ? 'no version' : result;
    };
    api.verify = () => {
      if (++state.validations === 2 && issue === 'stale') throw Error('stale');
    };
    if (issue === 'mismatch') api.readVersion = id => ({ ...deployed(version(id)), annotations: {} });
    await assert.rejects(promoteVersion(api, message), /stale|Concurrent|Unverified/);
    assert.deepEqual(state.commands.map(args => args[0]), ['upload']);
  }
});

test('failed live checks restore only the previously verified version and fail the release', async () => {
  const api = simulation();
  api.run = args => {
    api.state.commands.push(args);
    if (args[0] === 'upload') return 'Worker Version ID: ' + candidate;
    api.state.active = args[1].split('@')[0];
  };
  api.health = async mode => {
    if (mode === 'candidate') throw Error('wrong page');
    assert.equal(api.state.active, original);
  };
  await assert.rejects(promoteVersion(api, message), /restored/);
  assert.equal(api.state.active, original);
  assert.equal(api.state.commands.at(-1)[1], original + '@100%');
});

test('health checks do not overwrite a newer deployment or promote over a broken baseline', async () => {
  const api = simulation();
  api.health = async () => { throw Error('baseline unavailable'); };
  await assert.rejects(promoteVersion(api, message));
  assert.equal(api.state.commands.length, 0);
  api.health = async phase => {
    if (phase === 'candidate') {
      api.state.active = other;
      throw Error('wrong version');
    }
  };
  await assert.rejects(promoteVersion(api, message), /Concurrent/);
  assert.equal(api.state.active, other);
  assert.equal(api.state.commands.length, 2);
});

test('Cloudflare transport refuses partial traffic and unknown active state', async t => {
  const api = cloudflareRelease(env, () => {});
  let versions;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://api.cloudflare.com/client/v4/accounts/' + env.CLOUDFLARE_ACCOUNT_ID +
      '/workers/scripts/yamalverse-production/deployments');
    assert.equal(options.redirect, 'error');
    return Response.json({ success: true, result: { deployments: [{ versions }] } });
  });
  const current = { version_id: original, percentage: 100 };
  versions = [current];
  assert.equal(await api.readActive(), original);
  for (versions of [[], [current, current], [{ ...current, percentage: 90 }], [{ ...current, version_id: 'invalid' }]]) {
    await assert.rejects(api.readActive(), /single active/);
  }
});
