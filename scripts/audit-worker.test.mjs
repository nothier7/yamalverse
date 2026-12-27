import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { gzipSync } from 'node:zlib';
import { auditWorker, renderWorkerEnv, verifyWorkerEnv } from './audit-worker.mjs';

const modulePath = '.open-next/cloudflare/next-env.mjs';
const worker = '.wrangler/dry-run/worker.js';
const asset = '.open-next/assets/chunks/page.js';
const settings = { NEXT_PUBLIC_HOSTING_PLATFORM: 'cloudflare', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'public-reader' };

// Keep filesystem access entirely in-memory; tests must never touch real secrets.
function fixture(t) {
  const original = process.env;
  process.env = { CRON_SECRET: 'synthetic-env-value' };
  t.after(() => { process.env = original; });
  const files = new Map([
    ['.env.local', 'SUPABASE_SERVICE_ROLE_KEY=synthetic-prod-value'],
    ['.env.test.local', 'SUPABASE_SERVICE_ROLE_KEY=synthetic-test-value'],
    ['.dev.vars', 'STUDIO_STRIPE_WEBHOOK_SECRET=synthetic-webhook-value'],
    [modulePath, renderWorkerEnv({ ...settings, ...process.env })],
    [worker, 'const secret = process.env.CRON_SECRET;'],
    [asset, 'const reader = "public-reader";'],
  ]);
  const entries = path => {
    const prefix = path === '.' ? '' : path + '/';
    return [...new Set([...files.keys()].filter(key => key.startsWith(prefix))
      .map(key => key.slice(prefix.length).split('/')[0]))];
  };
  const stat = path => ({
    isDirectory: () => entries(path).length > 0,
    isFile: () => files.has(path) && files.get(path) !== null,
  });
  t.mock.method(fs, 'readdirSync', (path, options) => options?.withFileTypes
    ? entries(path).map(name => ({ name, ...stat(path + '/' + name) }))
    : entries(path));
  t.mock.method(fs, 'lstatSync', stat);
  t.mock.method(fs, 'readFileSync', (path, format) => format ? files.get(path) : Buffer.from(files.get(path)));
  t.mock.method(console, 'info', () => {});
  return files;
}

test('permits public settings and runtime secret references, rejects unsanitized or executable env modules', t => {
  const files = fixture(t);
  assert.doesNotMatch(files.get(modulePath), /CRON_SECRET|synthetic/);
  assert.doesNotThrow(auditWorker);
  files.set(modulePath, 'export const production = {"NEXT_PUBLIC_HOSTING_PLATFORM":"cloudflare","EXTRA":"synthetic-secret"};\n');
  assert.throws(verifyWorkerEnv, /not public-only/);
  files.set(modulePath, renderWorkerEnv(settings) + 'throw Error("synthetic-secret");');
  assert.throws(verifyWorkerEnv, /not public-only/);
  files.set(modulePath, renderWorkerEnv({ ...settings, NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.CRON_SECRET }));
  assert.throws(verifyWorkerEnv, /Private environment value/);
});

test('checks all env sources, process values, bundle source maps and compressed assets without exposing matches', t => {
  const files = fixture(t);
  for (const key of ['env', 'prod', 'test', 'webhook']) {
    files.set(worker + '.map', 'string literal: synthetic-' + key + '-value');
    assert.throws(auditWorker, { message: 'Private environment value found in Worker bundle.' });
  }
  files.delete(worker + '.map');
  files.set(asset + '.gz', gzipSync('synthetic-test-value'));
  assert.throws(auditWorker, { message: 'Private environment value found in static assets.' });
});

test('detects private token formats even without their corresponding local secrets', t => {
  const files = fixture(t);
  files.set(asset, 'sk_live_' + 'x'.repeat(24));
  assert.throws(auditWorker, /Possible private credential/);
  const token = role => 'eyJabc.' + Buffer.from(JSON.stringify({ role })).toString('base64url') + '.sig';
  files.set(asset, token('anon'));
  assert.doesNotThrow(auditWorker);
  files.set(asset, token('service_role'));
  assert.throws(auditWorker, /Service-role token/);
});

test('fails closed on private filenames, symlinks, missing code and malformed input without printing paths or data', t => {
  const files = fixture(t);
  for (const name of ['.env.development', '.dev.vars', '.git', '.npmrc', 'synthetic-name.pem']) {
    const path = '.open-next/assets/chunks/' + name;
    files.set(path, 'private file');
    assert.throws(auditWorker, { message: 'Private file found in static assets.' });
    files.delete(path);
  }
  files.set(asset, null);
  assert.throws(auditWorker, /Symlink or special file/);
  files.set(asset, 'public');
  files.set(worker, '');
  assert.throws(auditWorker, /Missing Worker code/);
  files.set(modulePath, 'export const production = {synthetic-private-value};\n');
  assert.throws(verifyWorkerEnv, error => !error.message.includes('synthetic-private-value'));
});
