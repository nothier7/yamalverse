// Run with an installed @electric-sql/pglite (or pass its absolute ESM entry).
// This is always an isolated in-memory database. It never uses DATABASE_URL.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const { PGlite } = await import(process.argv[2] ?? '@electric-sql/pglite');
const db = new PGlite();
const sql = await readFile(new URL('../supabase/migrations/202612280001_archive_revision.sql', import.meta.url), 'utf8');
const read = async () => {
  const { rows } = await db.query('select revision from public.yamal_archive_revision');
  assert.equal(rows.length, 1);
  return rows[0].revision;
};
try {
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role;
    create table public.yamal_matches (id int primary key, goals int);
    grant insert, update, delete, truncate, select on public.yamal_matches to service_role;
    insert into public.yamal_matches values (1,0),(2,1);
  `);
  await db.exec(sql);
  const original = await read();
  for (const role of ['anon', 'authenticated']) {
    await db.exec('set role ' + role);
    assert.equal(await read(), original);
    for (const op of ['delete from', 'truncate', 'update']) {
      const query = op + ' public.yamal_archive_revision' + (op === 'update' ? ' set revision=default' : '');
      await assert.rejects(db.exec(query), { code: '42501' });
    }
    await assert.rejects(db.exec('insert into public.yamal_archive_revision default values'), { code: '42501' });
    await assert.rejects(db.exec('select yv_internal.bump_archive_revision()'), { code: '42501' });
    await db.exec('reset role');
  }
  await db.exec('begin; update public.yamal_matches set goals = 3 where id = 1');
  assert.notEqual(await read(), original);
  await db.exec('rollback');
  assert.equal(await read(), original);
  for (const statement of [
    'update public.yamal_matches set goals = 2 where id = 1',
    'insert into public.yamal_matches values (3,0), (4,1)',
    'delete from public.yamal_matches where id = 2',
    'truncate public.yamal_matches',
  ]) {
    const before = await read();
    await db.exec('set role service_role; ' + statement + '; reset role');
    assert.notEqual(await read(), before, statement);
  }
  const last = await read();
  await db.exec(sql);
  assert.notEqual(await read(), last);
  console.info('Isolated archive revision: access, correction, rollback, insert, delete, truncate and reinstall passed.');
} finally {
  await db.close();
}
