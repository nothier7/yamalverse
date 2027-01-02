import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { mirrorEngagement } from '../cloudflare/report-replica.mjs';
import { honours } from '../src/app/honours/honoursData.ts';
import { readDaily, reportOptions, syncReports } from './d1-reports.mjs';
import { verifyTarget } from './d1-target.mjs';

function database(t) {
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  const execute = sql => sql.startsWith('SELECT') ? sqlite.prepare(sql).all() : sqlite.exec(sql);
  const binding = { prepare: sql => ({ bind: page => ({
    run() {
      sqlite.prepare(sql).run(page);
      return { success: true };
    },
  }) }) };
  return { execute, binding };
}

const counter = { day: '2026-12-25', surface: 'home', action: 'share', total: 13 };

test('remote writes require explicit flags and a unique matching production UUID', () => {
  assert.equal(reportOptions([]).remote, undefined);
  assert.equal(reportOptions(['--remote', '--verify']).verify, true);
  assert.equal(reportOptions(['--remote', '--apply', '--honours-only']).apply, true);
  for (const flags of [['--apply'], ['--remote'], ['--remote', '--apply', '--verify'], ['--test']]) {
    assert.throws(() => reportOptions(flags));
  }
  const name = 'yamalverse-public';
  const uuid = '52bab647-37ab-4360-8cf3-79d2598e3ca4';
  const bound = { database_id: uuid, database_name: name, binding: 'YV_PUBLIC_DB' };
  verifyTarget([bound], [{ name, uuid }]);
  assert.throws(() => verifyTarget([bound], [{ name, uuid: 'different' }]));
  assert.throws(() => verifyTarget([{ ...bound, database_id: 'different' }], [{ name, uuid }]));
  assert.throws(() => verifyTarget([bound, bound], [{ name, uuid }]));
  assert.throws(() => verifyTarget([bound, { binding: name, database_name: 'other' }], [{ name, uuid }]));
  assert.throws(() => verifyTarget([bound], [{ name, uuid }, { name, uuid: 'other' }]));
});

test('honours-only round trips both FIFAs, seasons, apostrophes and sources; check mode never writes', t => {
  const { execute } = database(t);
  assert.deepEqual(syncReports(execute, null), { honours: honours.length });
  assert.equal(execute('SELECT * FROM honours').length, honours.length);
  assert.equal(execute("SELECT * FROM honours WHERE title = 'The Best FIFA Men''s 11'").length, 2);
  execute("UPDATE honour_catalogue SET entries = json_set(entries, '$[0].sourceUrl', 'incorrect')");
  assert.throws(() => syncReports(sql => {
    assert.ok(sql.startsWith('SELECT'));
    return execute(sql);
  }, null, true), /Honours readback mismatch/);
  assert.equal(syncReports(execute, null).honours, honours.length);
});

test('late and duplicate events never double-count; mismatched totals and extra rows are visible', async t => {
  const { execute, binding } = database(t);
  const report = syncReports(execute, [counter]);
  assert.deepEqual(report, { honours: honours.length, counters: 1, events: 13 });
  assert.deepEqual(syncReports(execute, [counter]), report);
  const now = { ...counter, total: 17 };
  await mirrorEngagement(binding, [now]);
  await mirrorEngagement(binding, [counter]);
  syncReports(execute, null);
  assert.throws(() => syncReports(execute, [counter]), /Engagement readback mismatch/);
  assert.equal(syncReports(execute, [now], true).events, 17);
  await mirrorEngagement(binding, [{ ...counter, action: 'arrival' }]);
  assert.throws(() => syncReports(execute, [now], true), /Engagement readback mismatch/);
});

function source(page) {
  const order = [];
  return {
    from(name) { assert.equal(name, 'engagement_daily'); order.length = 0; return this; },
    select(columns, opts) {
      assert.equal(columns, 'day,surface,action,total');
      assert.equal(opts.count, 'exact');
      return this;
    },
    order(column) { order.push(column); return this; },
    range(start, end) {
      assert.deepEqual(order, ['day', 'surface', 'action']);
      assert.equal(end - start, 499);
      return page(start, end);
    },
  };
}

test('full history includes short pages and verifies every aggregate, with no visitor fields', async t => {
  const { execute } = database(t);
  const records = Array.from({ length: 1001 }, (_, i) => ({
    ...counter, day: new Date(Date.UTC(2021, 0, i + 1)).toISOString().slice(0, 10),
    total: String(i + 1), email: 'private@example.invalid',
  }));
  const rows = await readDaily(source(start => ({ count: records.length, data: records.slice(start, start + 311) })));
  assert.equal(rows.length, 1001);
  assert.equal(JSON.stringify(rows).includes('private'), false);
  assert.equal(syncReports(execute, rows).events, 501501);
  execute("UPDATE engagement_daily SET total = 1 WHERE total = 1001");
  assert.throws(() => syncReports(execute, rows, true), /Engagement readback mismatch/);
});

test('truncated, changing, duplicate or malformed source counters stop the sync', async () => {
  for (const page of [
    start => ({ count: 2, data: start ? [] : [counter] }),
    start => ({ count: 2 + start, data: [counter] }),
    () => ({ count: 2, data: [counter, counter] }),
    () => ({ count: 1, data: [counter], error: true }),
  ]) await assert.rejects(readDaily(source(page)));
  for (const unexpected of [{ total: 0 }, { total: '9007199254740992' }, { day: '2026-02-31' },
    { action: 'studio_open' }, { surface: 'private@example.invalid' }]) {
    await assert.rejects(readDaily(source(() => ({ count: 1, data: [{ ...counter, ...unexpected }] }))));
  }
});
