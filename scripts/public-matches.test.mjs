import test from 'node:test';
import assert from 'node:assert/strict';
import { createPublicReader } from '../cloudflare/public-matches.mjs';

const settings = { NEXT_PUBLIC_SUPABASE_URL: 'https://sormrbqsyjhwiszzysbg.supabase.co' };
const db = {};
const a = [{ id: 1, goals: 0 }];
const b = [{ id: 1, goals: 1 }];

test('1,000 warm requests and a five-minute recheck only read the replica once', async () => {
  let time = 0;
  let checks = 0;
  let reads = 0;
  const load = createPublicReader({
    now: () => time, marker: async () => { checks++; return 'initial'; },
    read: async () => { reads++; return a; }, copy: assert.fail, publish: assert.fail,
  });
  for (time = 0; time < 300_000; time += 300) assert.equal(await load(db, settings), a);
  assert.equal(checks, 1);
  assert.equal(await load(db, settings), a);
  assert.equal(checks, 2);
  assert.equal(reads, 1);
});

test('a correction with no new IDs refreshes once and publishes only the verified revision', async () => {
  let time = 1;
  const revisions = new Map([['old', a]]);
  const load = createPublicReader({
    now: () => time, marker: async () => time === 1 ? 'old' : 'edited',
    read: async (_, version) => revisions.get(version),
    copy: async () => ({ revision: 'edited-again', rows: b }),
    publish: async (_, version, rows) => revisions.set(version, rows),
  });
  assert.equal(await load(db, settings), a);
  time += 300_000;
  assert.equal(await load(db, settings), b);
  assert.equal(revisions.get('edited-again'), b);
  assert.equal(revisions.has('edited'), false);
});

test('concurrent refreshes in one millisecond cannot roll back the warm snapshot', async () => {
  const pending = Promise.withResolvers();
  let calls = 0;
  const load = createPublicReader({
    now: () => 1, marker: () => ++calls === 1 ? pending.promise : 'new',
    read: async (_, version) => version === 'old' ? a : b,
  });
  const first = load(db, settings);
  assert.equal(await load(db, settings), b);
  pending.resolve('old');
  assert.equal(await first, b);
  assert.equal(await load(db, settings), b);
});

test('expired data is not served on an unavailable marker, binding or a different project', async () => {
  let time = 1;
  const load = createPublicReader({
    now: () => time, marker: async () => time === 1 ? 'old' : null,
    read: async () => a, copy: assert.fail,
  });
  assert.equal(await load(db, settings), a);
  assert.equal(await load(null, settings), null);
  assert.equal(await load(db, { NEXT_PUBLIC_SUPABASE_URL: 'https://other.supabase.co' }), null);
  time += 300_000;
  assert.equal(await load(db, settings), null);
});

test('D1 outages reuse the verified origin and retry publishing without downloading again', async () => {
  let attempts = 0;
  let copies = 0;
  let time = 1;
  const load = createPublicReader({
    now: () => time, marker: async () => 'current', read: async () => { throw Error('offline'); },
    copy: async () => { copies++; return { revision: 'current', rows: b }; },
    publish: async () => { if (++attempts === 1) throw Error('D1 unavailable'); },
  });
  assert.equal(await load(db, settings), b);
  assert.equal(await load(db, settings), b);
  assert.equal(attempts, 1);
  time += 300_000;
  assert.equal(await load(db, settings), b);
  assert.equal(attempts, 2);
  assert.equal(copies, 1);
});
