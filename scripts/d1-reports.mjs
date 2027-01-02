import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual, parseArgs } from 'node:util';
import { counters, engagementUpsert } from '../cloudflare/report-replica.mjs';
import { honours as catalogueEntries } from '../src/app/honours/honoursData.ts';
import { createSupabaseServiceClient } from '../src/app/lib/supabaseServer.ts';
import { database, verifyTarget } from './d1-target.mjs';

// Keep display copy and translations out of the reporting mirror.
const honours = catalogueEntries.map(({ title, category, team, times, seasons, sourceUrl }) => ({
  title, category, ...(team ? { team } : {}), times, seasons, sourceUrl,
}));

const config = 'wrangler.production.jsonc';
const root = fileURLToPath(new URL('../', import.meta.url));
const schema = readFileSync(new URL('../cloudflare/d1/002-reports.sql', import.meta.url), 'utf8');

export function reportOptions(args) {
  const { values } = parseArgs({ args, options: {
    remote: { type: 'boolean' }, apply: { type: 'boolean' },
    verify: { type: 'boolean' }, 'honours-only': { type: 'boolean' },
  } });
  if (Number(!!values.apply) + Number(!!values.verify) !== Number(!!values.remote)) {
    throw Error('Use --remote with exactly one of --apply or --verify; omit both for a dry run');
  }
  return values;
}

export async function readDaily(db) {
  const rows = [];
  let expected;
  do {
    const { data, count, error } = await db.from('engagement_daily')
      .select('day,surface,action,total', { count: 'exact' })
      .order('day').order('surface').order('action').range(rows.length, rows.length + 499);
    expected ??= count;
    if (error || !Number.isSafeInteger(count) || count !== expected || !Array.isArray(data) ||
        !data.length || rows.length + data.length > count) {
      throw Error('Missing, incomplete or changing engagement data');
    }
    rows.push(...data);
  } while (rows.length < expected);
  return counters(rows);
}

class ReportError extends Error {}

function wrangler(stage, ...args) {
  const { status, stdout, stderr } = spawnSync('node_modules/.bin/wrangler',
    ['d1', ...args, '--config', config, '--json'], {
      cwd: root, encoding: 'utf8', timeout: 60_000, maxBuffer: 4_000_000,
      env: Object.fromEntries(Object.entries(process.env).filter(([key]) =>
        ['PATH', 'HOME', 'CI', 'CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_API_TOKEN'].includes(key))),
    });
  if (status !== 0) {
    const output = (stderr || '') + (stdout || '');
    const reason = ['Unknown arguments', 'no such table', 'syntax error', 'authentication error',
      'permission denied', 'SQLITE_ERROR', 'SQLITE_CONSTRAINT'].find(text => output.includes(text));
    throw new ReportError(stage + ': ' + (reason ?? 'Wrangler failed (exit ' + status + ')'));
  }
  try {
    return JSON.parse(stdout);
  } catch {
    throw new ReportError(stage + ': invalid Wrangler response');
  }
}

function remote() {
  const { d1_databases } = JSON.parse(readFileSync(root + config, 'utf8'));
  verifyTarget(d1_databases, wrangler('database lookup', 'list'));
  return (sql, stage) => {
    // A schema beginning with a "--" SQL comment would otherwise be parsed as a flag.
    const results = wrangler(stage, 'execute', database, '--remote', '--command=' + sql);
    if (!Array.isArray(results) || !results.length || results.some(result => result.success !== true)) {
      throw new ReportError(stage + ': D1 execution failed');
    }
    return results.at(-1).results;
  };
}

// Send only the validated aggregate projection and the reviewed public catalogue.
const literal = rows => "'" + JSON.stringify(rows).replaceAll("'", "''") + "'";
const compare = (a, b) => a.day.localeCompare(b.day) || a.surface.localeCompare(b.surface) || a.action.localeCompare(b.action);

export function syncReports(execute, source, verifyOnly = false) {
  const daily = source === null ? null : counters(source);
  if (!verifyOnly) {
    execute(schema, 'install reporting schema');
    execute(`INSERT INTO honour_catalogue (id, entries) VALUES (1, ${literal(honours)})
      ON CONFLICT(id) DO UPDATE SET entries = excluded.entries WHERE entries <> excluded.entries`, 'mirror honours');
    if (daily) {
      for (let offset = 0; offset < daily.length; offset += 500) {
        const values = literal(daily.slice(offset, offset + 500));
        execute(engagementUpsert.replace('?', () => values), 'mirror counters ' + offset);
      }
    }
  }
  const catalogue = execute('SELECT title, category, team, times, seasons, source_url FROM honours ORDER BY position', 'read honours')
    .map(({ title, category, team, times, seasons, source_url }) => ({
      title, category, ...(team === null ? {} : { team }), times, seasons: JSON.parse(seasons), sourceUrl: source_url,
    }));
  if (!isDeepStrictEqual(catalogue, honours)) throw new ReportError('Honours readback mismatch');
  if (!daily) return { honours: catalogue.length };
  const found = [];
  while (found.length <= daily.length) {
    const page = execute(`SELECT day, surface, action, total FROM engagement_daily
      ORDER BY day, surface, action LIMIT 500 OFFSET ${found.length}`, 'read counters ' + found.length);
    found.push(...page);
    if (page.length < 500) break;
  }
  if (!isDeepStrictEqual(counters(found).sort(compare), daily.sort(compare))) {
    throw new ReportError('Engagement readback mismatch');
  }
  return { honours: catalogue.length, counters: daily.length, events: daily.reduce((n, row) => n + row.total, 0) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let stage = 'parse flags';
  try {
    const options = reportOptions(process.argv.slice(2));
    stage = 'read Supabase aggregate counters';
    const daily = options['honours-only'] ? null : await readDaily(createSupabaseServiceClient(15_000));
    stage = 'check database binding';
    const sqlite = options.remote ? null : new (await import('node:sqlite')).DatabaseSync(':memory:');
    const execute = sqlite ? sql => sql.startsWith('SELECT') ? sqlite.prepare(sql).all() : sqlite.exec(sql) : remote();
    stage = 'validate reports';
    const result = syncReports(execute, daily, options.verify);
    sqlite?.close();
    console.info(options.remote ? 'D1 reports verified' : 'Local rehearsal only', result);
  } catch (error) {
    console.error('Reports not verified:', error instanceof ReportError ? error.message : stage);
    process.exitCode = 1;
  }
}
