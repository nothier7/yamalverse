import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import 'next/dist/server/node-environment-baseline.js';
import { createPatchedFetcher } from 'next/dist/server/lib/patch-fetch.js';
import { createDedupeFetch } from 'next/dist/server/lib/dedupe-fetch.js';
import { createPublicReader } from '../cloudflare/public-matches.mjs';
import { matchColumns, publishReplica, readReplica, sourceSnapshot } from '../cloudflare/match-replica.mjs';
import { migrateMatches, seedSql } from './d1-matches.mjs';

const marker = crypto.randomUUID();
const settings = {
  NEXT_PUBLIC_SUPABASE_URL: 'https://sormrbqsyjhwiszzysbg.supabase.co',
  NEXT_PUBLIC_SUPABASE_ANON_KEY: 'sb_publishable_test',
};
const rows = Array.from({ length: 208 }, (_, i) => ({
  ...Object.fromEntries(matchColumns.map(key => [key, null])),
  id: 338 - i, date: '2026-12-02', team: 'Barcelona', goals: 0, rating: 8.2, start: false,
  opponent: "L’Hospitalet 🎯 '; DROP TABLE match_snapshots; --",
}));

function source({ total = rows.length, revisions = [marker, marker, marker] } = {}) {
  return async (url, init) => {
    assert.equal(init.headers.apikey, settings.NEXT_PUBLIC_SUPABASE_ANON_KEY);
    if (url.pathname === '/rest/v1/yamal_archive_revision') return Response.json([{ revision: revisions.shift() }]);
    assert.equal(url.pathname + url.search, '/rest/v1/yamal_matches?select=*&order=id.desc');
    assert.equal(init.headers.Prefer, 'count=exact');
    return Response.json(rows, { headers: { 'content-range': '0-207/' + total } });
  };
}

function database(t) {
  const sql = new DatabaseSync(':memory:');
  t.after(() => sql.close());
  sql.exec(readFileSync('cloudflare/d1/001-matches.sql', 'utf8'));
  const db = {
    prepare(query) {
      const stmt = sql.prepare(query);
      return {
        run: () => stmt.run(),
        bind: (...args) => ({ first: () => stmt.get(...args), run: () => stmt.run(...args) }),
      };
    },
    batch(statements) {
      sql.exec('BEGIN');
      try {
        for (const statement of statements) statement.run();
        sql.exec('COMMIT');
      } catch (error) {
        sql.exec('ROLLBACK');
        throw error;
      }
    },
  };
  return { sql, db };
}

// Exercise the real Next fetch policy used when regenerating static pages.
// A plain fetch mock won't catch a no-store request turning ISR dynamic.
function regeneration(t, route, origin) {
  const page = { type: 'prerender-legacy', revalidate: 300, tags: null };
  const work = { route, isStaticGeneration: true, isBuildTimePrerendering: false };
  const request = createPatchedFetcher(createDedupeFetch(origin), {
    workAsyncStorage: { getStore: () => work },
    workUnitAsyncStorage: { getStore: () => page },
  });
  t.mock.method(globalThis, 'fetch', request);
  return page;
}

test('cold homepage regeneration reads D1 and rechecks after five minutes without becoming dynamic', async t => {
  const { db } = database(t);
  await publishReplica(db, marker, rows);
  const origin = t.mock.fn(source());
  const page = regeneration(t, '/', origin);
  let time = 0;
  const load = createPublicReader({ now: () => time, copy: assert.fail });
  assert.deepEqual(await load(db, settings), rows);
  time = 299_999;
  assert.deepEqual(await load(db, settings), rows);
  assert.equal(origin.mock.callCount(), 1);
  time++;
  assert.deepEqual(await load(db, settings), rows);
  assert.equal(origin.mock.callCount(), 2);
  assert.equal(page.revalidate, 300);
});

test('localized regeneration on a D1 miss verifies both sides of the copy and rejects racing edits', async t => {
  const { db } = database(t);
  const origin = t.mock.fn(source({ revisions: [marker, marker, crypto.randomUUID()] }));
  const page = regeneration(t, '/es', origin);
  await assert.rejects(createPublicReader()(db, settings), /revision changed/);
  assert.equal(origin.mock.callCount(), 4);
  assert.equal(page.revalidate, 300);
  assert.equal(await readReplica(db, marker), null);
});

test('public-only source requires a stable marker and exact complete range', async () => {
  assert.deepEqual(await sourceSnapshot(settings, source()), { revision: marker, rows });
  await assert.rejects(sourceSnapshot(settings, source({ total: 209 })), /Incomplete/);
  await assert.rejects(sourceSnapshot(settings, source({ revisions: [marker, crypto.randomUUID()] })), /changed/);
  await assert.rejects(sourceSnapshot({ ...settings, NEXT_PUBLIC_SUPABASE_ANON_KEY: 'sb_secret_bad' },
    () => assert.fail('unexpected network request')), /public Supabase/);
});

test('immutable snapshots preserve corrections across late and duplicate publications', async t => {
  const { db, sql } = database(t);
  const next = crypto.randomUUID();
  const corrected = rows.with(0, { ...rows[0], goals: 1 });
  assert.equal(await readReplica(db, marker), null);
  await publishReplica(db, next, corrected);
  await publishReplica(db, marker, rows);
  await publishReplica(db, marker, rows);
  assert.deepEqual(await readReplica(db, next), corrected);
  assert.deepEqual(await readReplica(db, marker), rows);
  await assert.rejects(publishReplica(db, next, rows), /mismatch/);
  assert.deepEqual(await readReplica(db, next), corrected);
  for (let i = 0; i < 5; i++) await publishReplica(db, crypto.randomUUID(), rows);
  assert.equal(sql.prepare('SELECT count(*) AS n FROM match_snapshots').get().n, 4);
  assert.equal(await readReplica(db, marker), null);
});

test('duplicate rows, private columns, oversized data and corrupted replicas fail closed', async t => {
  const { db, sql } = database(t);
  for (const list of [[], rows.toReversed(), [rows[0], rows[0]], [{ ...rows[0], email: null }], [{ id: 4 }]]) {
    await assert.rejects(publishReplica(db, marker, list), /Invalid/);
  }
  await assert.rejects(publishReplica(db, marker, [{ ...rows[0], team: 'x'.repeat(2_000_000) }]), /size/);
  await publishReplica(db, marker, rows);
  sql.exec("UPDATE match_snapshots SET payload = json_set(payload, '$[0].rating', 3)");
  assert.equal(await readReplica(db, marker), null);
  await publishReplica(db, marker, rows);
  assert.deepEqual(await readReplica(db, marker), rows);
  sql.exec("UPDATE match_snapshots SET digest = lower(hex(randomblob(32)))");
  await publishReplica(db, marker, rows);
  assert.deepEqual(await readReplica(db, marker), rows);
});

test('CLI dry-run has no D1 calls and the exact staged SQL round trips all fields through SQLite', async t => {
  const { db, sql } = database(t);
  const dry = await migrateMatches([], { settings, request: source(), run: () => assert.fail('D1 write') });
  assert.equal(dry.count, rows.length);
  assert.ok(dry.bytes > 100_000);
  const script = await seedSql(marker, rows);
  assert.ok(script.split(';').every(s => Buffer.byteLength(s) < 100_000));
  sql.exec(script);
  sql.exec(script);
  assert.deepEqual(await readReplica(db, marker), rows);
  const flat = sql.prepare('SELECT data FROM yamal_matches WHERE revision=? ORDER BY id DESC').all(marker);
  assert.deepEqual(flat.map(row => JSON.parse(row.data)), rows);
});

test('CLI verify checks the target, every value and the closing Supabase revision without writing', async t => {
  const { sql } = database(t);
  sql.exec(await seedSql(marker, rows));
  const run = (command, ...args) => {
    if (command === 'list') return [{ name: 'yamalverse-public', uuid: '52bab647-37ab-4360-8cf3-79d2598e3ca4' }];
    assert.equal(command, 'execute');
    assert.deepEqual(args.slice(0, 3), ['yamalverse-public', '--remote', '--command']);
    assert.match(args[3], /^SELECT /);
    return [{ success: true, results: sql.prepare(args[3]).all() }];
  };
  const verify = request => migrateMatches(['--verify'], { settings, request, run });
  assert.equal((await verify(source())).verified, true);
  await assert.rejects(verify(source({ revisions: [marker, marker, crypto.randomUUID()] })), /Source changed/);
  await assert.rejects(migrateMatches(['--apply'], { settings, request: source(), run: () => [] }), /Unexpected D1/);
  sql.exec("UPDATE match_snapshots SET payload = json_set(payload, '$[1].rating', 9.2)");
  await assert.rejects(verify(source()), /mismatch/);
});
