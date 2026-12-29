import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { gzipSync } from 'node:zlib';
import { auditTransferInputs, auditWorker, renderWorkerEnv, verifyWorkerEnv } from './audit-worker.mjs';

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
    isDirectory: () => !files.has(path) && entries(path).length > 0,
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

const server = '.open-next/server-functions/default';
const og = server + '/node_modules/next/dist/compiled/@vercel/og';
function transfer(t) {
  const files = fixture(t);
  for (const file of ['.build/durable-objects/queue.js', 'middleware/handler.mjs',
    'worker.js', 'graphic-files.txt', 'pages.json', 'charts.json', 'release.json']) {
    files.set('.open-next/' + file, 'public input');
  }
  for (const file of ['/resvg.wasm', '/yoga.wasm', '/Geist-Regular.ttf.bin']) files.set(og + file, 'public binary');
  files.set(server + '/handler.mjs', 'generated source');
  return files;
}

test('production requires the configured GA4 ID and tag loader in the same public browser chunk', t => {
  const files = transfer(t);
  const chunk = '.open-next/assets/_next/static/chunks/app.js';
  const id = 'G-0123456789';
  const loader = 'script.src="https://www.googletagmanager.com/gtag/js?id="+id';
  const valid = 'const id="' + id + '";' + loader;
  const failure = { message: 'GA4 browser bundle does not match production settings.' };
  files.set(modulePath, renderWorkerEnv({ ...settings, NEXT_PUBLIC_GA_MEASUREMENT_ID: id }));
  files.set(server + '/handler.mjs', valid);
  files.set(chunk + '.map', valid);
  files.set(asset, valid);
  assert.throws(auditTransferInputs, failure);
  files.set(chunk, loader);
  files.set(chunk.replace('app.js', 'other.js'), 'const id="' + id + '";');
  assert.throws(auditTransferInputs, failure);
  files.set(chunk, valid.replace(id, id + 'X'));
  assert.throws(auditTransferInputs, failure);
  files.set(chunk, valid.replace(id, 'G-ZYXWVUTSRQ'));
  assert.throws(auditTransferInputs, failure);
  files.set(chunk, valid);
  assert.doesNotThrow(auditTransferInputs);
  files.set(chunk, valid + ';const stale="G-ZYXWVUTSRQ";');
  assert.throws(auditTransferInputs, failure);
  files.set(modulePath, renderWorkerEnv({ ...settings, NEXT_PUBLIC_GA_MEASUREMENT_ID: '' }));
  assert.doesNotThrow(auditTransferInputs);
});

test('checks every transfer input, not just the dry-run bundle or unrelated intermediates', t => {
  const files = transfer(t);
  files.set(server + '/.next/cache/match-details.json', 'synthetic-env-value');
  assert.doesNotThrow(auditTransferInputs);
  for (const [path, original] of files) {
    if (!path.startsWith('.open-next/') || path.includes('/.next/cache/') || path === modulePath) continue;
    files.set(path, 'synthetic-env-value');
    assert.throws(auditTransferInputs, /Private environment value/);
    files.set(path, original);
  }
  files.set(server + '/handler.mjs', 'sk_live_' + 'x'.repeat(24));
  assert.doesNotThrow(auditWorker);
  assert.throws(auditTransferInputs, /Possible private credential/);
});

test('transfer rejects links at any depth, private files and incomplete inputs without leaking paths', t => {
  const files = transfer(t);
  for (const path of ['.open-next', '.open-next/cloudflare', '.open-next/middleware/link',
    server + '/node_modules', og, og + '/yoga.wasm', '.open-next/pages.json']) {
    const original = files.get(path);
    files.set(path, null);
    assert.throws(auditTransferInputs, /Symlink|regular/);
    if (original) files.set(path, original);
    else files.delete(path);
  }
  files.set('.open-next/.build/private.pem', 'private file');
  assert.throws(auditTransferInputs, /Private file/);
  files.delete('.open-next/.build/private.pem');
  files.set(modulePath, 'export const production = {synthetic-private-value};\n');
  assert.throws(auditTransferInputs, error => !error.message.includes('synthetic'));
  files.set(modulePath, renderWorkerEnv(settings));
  files.delete(og + '/resvg.wasm');
  assert.throws(auditTransferInputs, error => !error.message.includes(og));
});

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
