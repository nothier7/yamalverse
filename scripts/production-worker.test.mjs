import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { productionWorker, verifyProductionConfig } from './production-worker.mjs';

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
