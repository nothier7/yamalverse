import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { refreshReadiness } from './refresh-readiness.mjs';

const files = ['runner-preflight.yml', 'refresh-ai-insight.yml', 'refresh-top-right.yml'];
const now = Date.parse('2026-12-28T15:00:00Z');
const ago = hours => new Date(now - hours * 3600000).toISOString();

function fixture() {
  const main = { sha: 'a'.repeat(40), protected: true };
  const secrets = new Set();
  const workflows = files.map(file => {
    const path = '.github/workflows/' + file;
    const yaml = readFileSync(new URL('../' + path, import.meta.url), 'utf8');
    for (const [, name] of yaml.matchAll(/secrets\.([A-Z_]+)/g)) secrets.add(name);
    return { path, state: 'active' };
  });
  const credentials = Array.from(secrets, name => ({ name, updated_at: ago(36) }));
  const settings = { count: 1, flags: [{ enabled: true, updated_at: ago(25) }] };
  const runs = files.map((file, i) => ({
    id: i + 1, run_attempt: 2, head_sha: main.sha, head_branch: 'main',
    event: i === 0 ? 'workflow_dispatch' : 'schedule', created_at: ago(i === 0 ? 30 : 2),
    status: 'completed', conclusion: 'success',
  }));
  const jobs = files.map((file, i) => i === 0 ? [{ name: 'check', conclusion: 'success' }] :
    [{ name: 'refresh', conclusion: 'success' }, { name: 'legacy-vercel', conclusion: 'skipped' }]);
  const responses = new Map([
    ['branches/main', main],
    ['actions/secrets?per_page=100', credentials],
    ['actions/workflows?per_page=100', workflows],
    ['actions/variables?per_page=100', settings],
  ]);
  files.forEach((file, i) => {
    responses.set('actions/workflows/' + file + '/runs?branch=main&per_page=1', runs[i]);
    responses.set('actions/runs/' + runs[i].id + '/attempts/2/jobs', jobs[i]);
  });
  const get = path => {
    assert.ok(responses.has(path), 'unexpected query: ' + path);
    return responses.get(path);
  };
  return { main, credentials, settings, workflows, runs, jobs, get, check: () => refreshReadiness(get, now) };
}

test('cutover requires protected main, all workflow secrets and enabled workflows; no secret contents appear', () => {
  const f = fixture();
  f.main.protected = false;
  f.workflows[1].state = 'disabled_inactivity';
  const names = f.credentials.splice(0).map(secret => secret.name);
  f.credentials.push({ name: 'UNRELATED', value: 'never print me' });
  const result = f.check();
  assert.equal(result.status, 'blocked');
  for (const name of names) assert.ok(result.issues.includes('Missing Actions secret: ' + name));
  assert.equal(result.issues.length, names.length + 2);
  assert.doesNotMatch(JSON.stringify(result), /UNRELATED|never print me/);
});

test('the preflight must be a successful manual check on current main, after the latest rotation', () => {
  const f = fixture();
  f.settings.flags = [];
  assert.equal(f.check().status, 'ready-to-enable');
  for (const patch of [{ event: 'schedule' }, { head_sha: 'b'.repeat(40) }, { head_branch: 'other' },
    { conclusion: 'failure' }, { status: 'queued' }, { created_at: ago(37) }, { id: null }]) {
    const original = { ...f.runs[0] };
    Object.assign(f.runs[0], patch);
    assert.equal(f.check().status, 'blocked');
    Object.assign(f.runs[0], original);
  }
  f.jobs[0][0].conclusion = 'skipped';
  assert.equal(f.check().status, 'blocked');
});

test('green legacy runs, stale or skipped publishers and an invalid switch cannot prove cutover', () => {
  for (const i of [1, 2]) {
    const f = fixture();
    f.runs[i].event = 'workflow_dispatch';
    assert.equal(f.check().status, 'runners-verified');
    f.runs[i].created_at = ago(24);
    assert.equal(f.check().status, 'blocked');
    f.runs[i].created_at = ago(2);
    f.settings.flags[0].updated_at = ago(1);
    assert.equal(f.check().status, 'blocked');
    f.settings.flags[0].updated_at = ago(25);
    f.jobs[i][1].conclusion = 'success';
    assert.equal(f.check().status, 'blocked');
    f.jobs[i][0].conclusion = 'skipped';
    assert.equal(f.check().status, 'blocked');
  }
  const f = fixture();
  f.settings.flags[0].enabled = false;
  assert.equal(f.check().status, 'blocked');
});

test('a changed branch or incomplete repository settings fail closed', () => {
  const f = fixture();
  let reads = 0;
  const changed = refreshReadiness(path => path === 'branches/main' && reads++ ?
    { sha: 'b'.repeat(40), protected: true } : f.get(path), now);
  assert.equal(changed.status, 'blocked');
  f.settings.count = 101;
  assert.throws(f.check, /Incomplete settings/);
});
