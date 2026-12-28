import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import test from 'node:test';
import { joinInvocations, readMetrics } from './staging-metrics.mjs';
import { deployedVersion, startStagingTail, tailCollector, waitForRound } from './staging-tail.mjs';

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

test('only a single deploy version is evidence; stream diagnostics omit raw events', () => {
  const output = 'Current Version ID: ' + version + '\n';
  assert.equal(deployedVersion(output), version);
  assert.equal(deployedVersion(output + output), undefined);
  assert.equal(deployedVersion('Current Version ID: private-token'), undefined);
  const c = tailCollector();
  c.push(line() + line({ truncated: true }) + line({ event: { type: 'overload' } }) + '{malformed}\n');
  assert.deepEqual(c.diagnostics(), { overloads: 1, malformed: 1, rejected: 1, received: 1 });
});

const second = 'b7120f8adff5c3eb';
const pair = { results: [], dynamic: [...report.dynamic, { path: '/', round: 'repeat', ray: { id: second } }] };
const event = (id, changes) => ({
  $workers: { scriptName, eventType: 'fetch', cpuTimeMs: 2, wallTimeMs: 10,
    outcome: 'ok', scriptVersion: { id: version }, ...changes },
  $metadata: { rayId: id, message: 'private-token' },
});
const noWait = async () => {};
const reader = (...events) => ({ version, live: { version, events: () => events, diagnostics: () => ({ received: events.length }) } });

test('full live evidence skips REST; partial tail merges only matching stored invocations', async () => {
  let calls = 0;
  const account = { events(from, to, id) {
    calls++;
    assert.equal(from, 500);
    assert.ok(to > from);
    assert.equal(id, version);
    return [event(rayId), event(second, { scriptVersion: { id: previous } }),
      event(second, { cpuTimeMs: 10 }), event(second, { truncated: true })];
  } };
  const complete = await readMetrics(account, report, 5500, reader(event(rayId)), noWait);
  assert.equal(complete.missing, 0);
  assert.equal(calls, 0);
  const result = await readMetrics(account, pair, 5500, reader(event(rayId)), noWait);
  assert.equal(calls, 1);
  assert.equal(result.missing, 0);
  assert.equal(result.atBudget, 1);
  assert.equal(result.outsideTarget, 1);
  assert.equal(result.sources.tailMissing, 1);
  assert.equal(JSON.stringify(result).includes('private-token'), false);
});

test('denied storage preserves partial metrics and keeps listening to late live data', async () => {
  let calls = 0;
  const account = { events() { calls++; throw new Error('HTTP 403'); } };
  const live = [event(rayId, { outcome: 'exceededCpu' })];
  const partial = await readMetrics(account, pair, 5500, reader(...live), noWait);
  assert.equal(calls, 1);
  assert.equal(partial.failures, 1);
  assert.equal(partial.missing, 1);
  const result = await readMetrics(account, pair, 5500, { version, live: {
    version, events: () => live, diagnostics: () => ({}),
  } }, async ms => { if (ms === 20000) live.push(event(second)); });
  assert.equal(calls, 2);
  assert.equal(result.missing, 0);
  assert.equal(result.failures, 1);
});

test('duplicate and conflicting evidence never becomes a pass after a later clean read', async () => {
  for (const duplicate of [true, false]) {
    let attempt = 0;
    const account = { events: () => {
      if (attempt++ > 0) return [event(rayId), event(second)];
      return duplicate ? [event(second), event(second)] : [event(rayId, { cpuTimeMs: 15 }), event(second)];
    } };
    const result = await readMetrics(account, pair, 5500, reader(event(rayId)), noWait);
    assert.equal(result.missing, 1);
    assert.equal(attempt, 3);
  }
});

test('stored-only fallback requires a verified version and can span ingestion polls', async () => {
  let count = 0;
  const account = { events: () => [event(count++ ? second : rayId)] };
  await assert.rejects(readMetrics(account, pair, 5500, {}, noWait), /version/);
  await assert.rejects(readMetrics(account, pair, 5500, { ...reader(), version: previous }, noWait), /version/);
  const result = await readMetrics(account, pair, 5500, { version }, noWait);
  assert.equal(result.missing, 0);
  assert.equal(count, 2);
});

test('the expiry wait detects sleep and clock changes before the next round', async () => {
  let time = 0, checks = 0;
  const check = () => { checks++; };
  const until = wait => waitForRound(305000, check, () => time, wait);
  await until(ms => { time += ms; });
  assert.equal(time, 305000);
  for (time of [0, 304999, 26 * 60000]) {
    await assert.rejects(until(ms => { time += ms + 26 * 60000; }), /clock jumped/);
  }
  time = 30000;
  await assert.rejects(until(() => { time -= 10000; }), /clock jumped/);
  time = 305000;
  await assert.rejects(waitForRound(time, () => { time += 60000; }, () => time), /clock jumped/);
  assert.equal(checks, 1);
});

const gate = 'c7120f8adff5c3eb';
const otherGate = 'd7120f8adff5c3eb';
async function isolatedTail(t) {
  const children = [];
  const tail = startStagingTail('wrangler', {}, () => {
    const proc = Object.assign(new EventEmitter(), {
      exitCode: null, stdout: new PassThrough(), kill() { this.killed = true; },
    });
    children.push(proc);
    return proc;
  }, noWait);
  t.after(tail.stop);
  function send(id, revision = version) {
    children.at(-1).stdout.write(line({ scriptVersion: { id: revision },
      event: { request: { headers: { 'cf-ray': id } } } }));
    return id;
  }
  const live = await tail.reader(send(gate), version);
  send(rayId);
  return { live, children, send };
}

test('a closed tail can reconnect only on a fresh gate for the same Worker version', async t => {
  const { live, children, send } = await isolatedTail(t);
  await live.confirm(() => send(otherGate));
  assert.equal(children.length, 1);
  children[0].emit('close');
  assert.equal(live.diagnostics().closed, true);
  await live.confirm(() => send('e7120f8adff5c3eb'));
  assert.equal(live.diagnostics().restarts, 1);
  assert.equal(live.diagnostics().closed, false);
  send(second);
  const result = await readMetrics(null, pair, 0, { live, version }, noWait);
  assert.equal(result.missing, 0);
  send(rayId);
  assert.equal(joinInvocations(pair, live.events()).missing, 1, 'conflicting streams must never hide a duplicate');
});

test('a different version after disconnect aborts the run', async t => {
  const { live, children, send } = await isolatedTail(t);
  children[0].emit('error', Error('private-token'));
  await assert.rejects(live.confirm(() => send(otherGate, previous)), /versions disagree/);
  assert.equal(children.length, 2);
  assert.equal(JSON.stringify(live.diagnostics()).includes('private-token'), false);
});

test('a silent tail keeps prior measurements and falls back to REST, excluding unverified sessions', async t => {
  const { live, children, send } = await isolatedTail(t);
  await live.confirm(() => {
    if (children.length === 2) send(second);
    return otherGate;
  });
  assert.equal(children.length, 2);
  assert.ok(children.every(c => c.killed));
  assert.equal(joinInvocations(pair, live.events()).missing, 1);
  const result = await readMetrics({ events: () => [event(second)] }, pair, 5500, { version, live }, noWait);
  assert.equal(result.missing, 0);
  assert.equal(result.sources.storedRays, 1);
});
