import { readFileSync } from 'node:fs';
import { readMatchAdvancedStats } from '../src/app/lib/matchAdvancedStats.ts';

const identity = ['date', 'team', 'opponent', 'competition'];

function requireValue(condition, message) {
  if (!condition) throw new Error(message);
}

function readInput() {
  const input = JSON.parse(readFileSync(0, 'utf8'));
  requireValue(input && Number.isInteger(input.id) && input.id > 0 && input.id <= 2_147_483_647, 'Expected an existing match ID');
  requireValue(identity.every(field => typeof input[field] === 'string' && input[field].trim()), 'Missing match identity fields');
  requireValue(/^\d{4}-\d{2}-\d{2}$/.test(input.date) && /^\d+-\d+$/.test(input.score), 'Use an ISO date and a team-first score');
  const advanced = readMatchAdvancedStats(input.stats, input.source);
  requireValue(advanced.kind === 'recorded', advanced.kind === 'invalid' ? advanced.reason : 'Supply at least one verified stat');
  return { input, stats: advanced.stats };
}

async function enrich(input, stats, write) {
  const url = new URL('/rest/v1/yamal_matches', process.env.NEXT_PUBLIC_SUPABASE_URL);
  requireValue(url.protocol === 'https:' && url.hostname.endsWith('.supabase.co'), 'Unexpected Supabase project URL');
  const readKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const writeKey = write ? process.env.SUPABASE_SERVICE_ROLE_KEY : null;
  requireValue(readKey && (!write || writeKey), 'Missing Supabase configuration');
  const fields = Object.keys(stats);
  const exact = Object.fromEntries(identity.map(field => [field, `eq.${input[field]}`]));
  const fixture = { id: `eq.${input.id}`, ...exact };

  async function request(query, patch = null) {
    const key = patch ? writeKey : readKey;
    const target = new URL(url);
    target.search = new URLSearchParams({ ...fixture, ...query });
    const headers = { apikey: key };
    if (key.split('.').length === 3) headers.Authorization = `Bearer ${key}`;
    if (patch) Object.assign(headers, { 'Content-Type': 'application/json', Prefer: 'return=representation' });
    const res = await fetch(target, {
      method: patch ? 'PATCH' : 'GET', headers, redirect: 'error', signal: AbortSignal.timeout(15_000),
      body: patch ? JSON.stringify(patch) : undefined,
    });
    requireValue(res.ok, `Supabase request failed (HTTP ${res.status})`);
    const rows = await res.json();
    requireValue(Array.isArray(rows) && rows.length === 1, 'Expected exactly one matching row; inspect the fixture before retrying');
    return rows[0];
  }

  const before = await request({ select: '*' });
  const score = before.result_score?.match(/^(\d+)\s*[-–]\s*(\d+)/)?.slice(1).join('-');
  requireValue(score === input.score, 'The stored score does not match; no stats were changed');
  if (!fields.every(field => Object.hasOwn(before, field))) {
    requireValue(!write, 'Apply the match advanced stats migration first');
    return { id: input.id, status: 'migration_required', proposed: stats };
  }
  const matches = row => fields.every(field => row[field] === stats[field]);
  if (matches(before)) return { id: input.id, status: 'already_recorded', stats };
  requireValue(fields.every(field => before[field] === null), 'Advanced stats already exist; no stats were changed');
  if (!write) return { id: input.id, status: 'dry_run', proposed: stats };

  const blanks = Object.fromEntries(fields.map(field => [field, 'is.null']));
  const filter = { result_score: `eq.${before.result_score}` };
  const changed = await request({ ...blanks, ...filter, select: fields.join(',') }, stats);
  const after = await request({ ...filter, select: fields.join(',') });
  requireValue(matches(changed) && matches(after), 'Advanced stats did not match the Supabase readback');
  return { id: input.id, status: 'saved', stats };
}

try {
  const flags = process.argv.slice(2);
  requireValue(flags.length === 0 || (flags.length === 1 && flags[0] === '--write'), 'Use no arguments for a dry run, or --write to save');
  const { input, stats } = readInput();
  console.log(JSON.stringify(await enrich(input, stats, flags.length === 1), null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
