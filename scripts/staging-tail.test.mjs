import assert from 'node:assert/strict';
import test from 'node:test';
import { joinInvocations } from './staging-metrics.mjs';
import { tailCollector } from './staging-tail.mjs';

const version = 'a7776b00-d20a-421c-8daf-1fdd3f669240';
const previous = '2532189e-3d35-4117-820f-4140a6515100';
const rayId = 'a7120f8adff5c3eb';
const scriptName = 'yamalverse-staging';
const report = { results: [], dynamic: [{ path: '/', round: 'first', ray: { id: rayId } }] };

function line(overrides = {}) {
  return JSON.stringify({
    scriptName, scriptVersion: { id: version }, truncated: false, cpuTime: 2, wallTime: 10, outcome: 'ok',
    event: { request: { headers: { 'cf-ray': rayId.toUpperCase() + '-EWR', authorization: 'private-token' },
      url: 'https://example.com/?private=query' } },
    logs: [{ message: ['private "} and {'] }], ...overrides,
  }, null, 2) + '\n';
}

test('join split tail records by version and ray without exposing headers, request or logs', () => {
  const c = tailCollector();
  const data = line() + line({ scriptVersion: { id: previous },
    event: { request: { headers: { 'cf-ray': 'f7120f8adff5c3eb-FRA' } } } });
  for (const char of data) c.push(char);
  assert.equal(c.version(rayId), version);
  assert.equal(c.version('unknown'), undefined);
  assert.equal(c.events(previous).length, 1);
  assert.deepEqual(c.events(version), [{ $metadata: { rayId }, $workers: {
    scriptName, eventType: 'fetch', cpuTimeMs: 2, wallTimeMs: 10, outcome: 'ok',
  } }]);
  assert.equal(joinInvocations(report, c.events(version)).rows[0].cpuMs, 2);
});

test('ignore invalid tail data without losing the next complete record or hiding failures', () => {
  const c = tailCollector();
  c.push('not JSON\n{bad json}\n' + [
    { scriptName: 'production' }, { truncated: true }, { scriptVersion: null }, { event: {} },
    { scriptVersion: { id: '-'.repeat(36) } },
    { event: { request: { headers: { 'cf-ray': 'private-token' } } } },
    { cpuTime: undefined }, { cpuTime: '2' }, { cpuTime: -1 }, { wallTime: null }, { wallTime: -1 },
    { outcome: null },
  ].map(line).join(''));
  assert.deepEqual(c.events(version), []);
  assert.equal(c.version(rayId), undefined);
  c.push(line({ cpuTime: 0, outcome: 'exceededCpu' }));
  assert.equal(joinInvocations(report, c.events(version)).failures, 1);
});

test('duplicate rays cannot prove a deployment version or pass the invocation gate', () => {
  const c = tailCollector();
  c.push(line() + line());
  assert.equal(c.version(rayId), undefined);
  assert.equal(c.events(version).length, 2);
  assert.equal(joinInvocations(report, c.events(version)).missing, 1);
});
