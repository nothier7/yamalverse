import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { devNull, tmpdir } from 'node:os';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { pathToFileURL } from 'node:url';
import { encodeReplica, pruneSnapshots, sourceSnapshot } from '../cloudflare/match-replica.mjs';
import { archiveMarker } from '../cloudflare/page-revisions.mjs';
import { database, verifyTarget } from './d1-target.mjs';

const schema = readFileSync(new URL('../cloudflare/d1/001-matches.sql', import.meta.url), 'utf8');

// Wrangler imports the file transactionally. Hex chunks keep arbitrary
// UTF-8 out of SQL syntax and individual statements below D1's 100 KB cap.
export async function seedSql(revision, rows) {
  const { payload, digest, count } = await encodeReplica(revision, rows);
  const inserts = payload.match(/.{1,10000}/gsu).map(part =>
    "INSERT INTO yv_match_transfer VALUES (CAST(X'" + Buffer.from(part).toString('hex') + "' AS TEXT));"
  );
  return [
    schema,
    'CREATE TABLE yv_match_transfer (part TEXT NOT NULL);',
    ...inserts,
    'INSERT INTO match_snapshots (revision, payload, digest, row_count)',
    `SELECT '${revision}', group_concat(part, ''), '${digest}', ${count}`,
    'FROM (SELECT part FROM yv_match_transfer ORDER BY rowid) WHERE true',
    'ON CONFLICT(revision) DO NOTHING;',
    'DROP TABLE yv_match_transfer;',
    pruneSnapshots + ';',
  ].join('\n');
}

function wrangler(...args) {
  const { PATH, HOME } = process.env;
  const output = execFileSync('node_modules/.bin/wrangler', [
    'd1', ...args, '--config', 'wrangler.production.jsonc', '--json', '--env-file', devNull,
  ], {
    encoding: 'utf8', maxBuffer: 8_000_000, timeout: 120_000, stdio: ['ignore', 'pipe', 'ignore'],
    env: { PATH, HOME, CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: 'false', WRANGLER_SEND_METRICS: 'false' },
  });
  // File imports can include progress notices even with --json. Rely on
  // the exit status and the subsequent exact readback, not import stdout.
  if (!args.includes('--file')) return JSON.parse(output);
}

function applyFile(run, sql) {
  const dir = mkdtempSync(join(tmpdir(), 'yv-match-'));
  const path = join(dir, 'seed.sql');
  try {
    writeFileSync(path, sql, { flag: 'wx', mode: 0o600 });
    run('execute', database, '--remote', '--file', path, '--yes');
  } finally {
    unlinkSync(path);
    rmdirSync(dir);
  }
}

export async function migrateMatches(args, {
  settings = process.env, request = fetch, run = wrangler, report = () => {},
} = {}) {
  const [mode = '--dry-run'] = args;
  if (args.length > 1 || !['--dry-run', '--apply', '--verify'].includes(mode)) throw Error('Invalid mode');
  if (!/^https:\/\/sormrbqsyjhwiszzysbg\.supabase\.co\/?$/.test(settings.NEXT_PUBLIC_SUPABASE_URL)) {
    throw Error('Unexpected source');
  }
  report('copying the public Supabase archive');
  const { revision, rows } = await sourceSnapshot(settings, request);
  const { payload, digest, count } = await encodeReplica(revision, rows);
  const summary = { mode, revision, count, digest, bytes: Buffer.byteLength(payload) };
  if (mode === '--dry-run') return summary;
  report('checking the D1 binding and Wrangler account');
  const config = JSON.parse(readFileSync('wrangler.production.jsonc', 'utf8'));
  verifyTarget(config.d1_databases, run('list'));
  if (mode === '--apply') {
    report('importing the transactional D1 file; check --verify before retrying');
    applyFile(run, await seedSql(revision, rows));
  }
  report('reading back D1; rerun --verify');
  const results = run('execute', database, '--remote', '--command',
    `SELECT payload, digest, row_count FROM match_snapshots WHERE revision = '${revision}'`);
  if (results.length !== 1 || results[0].success !== true) throw Error('D1 query failed');
  report('comparing every match value and revision digest');
  const result = results[0].results;
  if (result.length !== 1 || result[0].digest !== digest || result[0].row_count !== count ||
      result[0].payload !== payload || !isDeepStrictEqual(JSON.parse(result[0].payload), rows)) {
    throw Error('D1 data mismatch');
  }
  report('confirming the Supabase revision is still current');
  if (await archiveMarker(settings, request) !== revision) throw Error('Source changed; retry the copy');
  return { ...summary, verified: true };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let stage = 'checking arguments and source project';
  try {
    console.info(JSON.stringify(await migrateMatches(process.argv.slice(2), { report: s => { stage = s; } })));
  } catch {
    // Never log provider responses, SQL, credentials or subprocess diagnostics.
    console.error('Match replica stopped while ' + stage + '.');
    process.exitCode = 1;
  }
}
