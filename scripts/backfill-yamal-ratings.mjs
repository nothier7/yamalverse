import { readFileSync } from 'node:fs';

const identity = ['date', 'team', 'opponent', 'competition'];
const select = ['id', ...identity, 'result_score', 'rating'].join(',');

function requireValue(condition, message) {
  if (!condition) throw new Error(message);
}

function parseBatch(path) {
  const rows = JSON.parse(readFileSync(path, 'utf8'));
  requireValue(Array.isArray(rows) && rows.length > 0 && rows.length <= 25, 'Use a batch of 1 to 25 verified matches');
  const seen = new Set();
  for (const row of rows) {
    requireValue(row && Number.isSafeInteger(row.id) && row.id > 0 && !seen.has(row.id), 'Invalid or duplicate match ID');
    seen.add(row.id);
    requireValue(identity.every(field => typeof row[field] === 'string' && row[field].trim()), `Missing fixture data for ${row.id}`);
    requireValue(/^\d{4}-\d{2}-\d{2}$/.test(row.date) && /^\d+-\d+$/.test(row.score), `Invalid date or team-first score for ${row.id}`);
    requireValue(Number.isFinite(row.rating) && row.rating >= 3 && row.rating <= 10 && Number.isInteger(row.rating * 10), `Invalid rating for ${row.id}`);
    const url = new URL(row.source);
    requireValue(url.origin === 'https://www.sofascore.com' && /^\/(?:football\/match|news)\//.test(url.pathname), `Invalid Sofascore citation for ${row.id}`);
  }
  return rows;
}

function scoreKey(value) {
  return value?.trim().match(/^(\d+)\s*[-–]\s*(\d+)/)?.slice(1).join('-');
}

async function run(batch, write) {
  const endpoint = new URL('/rest/v1/yamal_matches', process.env.NEXT_PUBLIC_SUPABASE_URL);
  requireValue(endpoint.protocol === 'https:' && endpoint.hostname.endsWith('.supabase.co'), 'Unexpected Supabase project URL');
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const writeKey = write ? process.env.SUPABASE_SERVICE_ROLE_KEY : null;
  requireValue(publicKey && (!write || writeKey), 'Missing Supabase read key or server-side write key');

  async function request(query, { method = 'GET', key = publicKey, body } = {}) {
    const target = new URL(endpoint);
    target.search = new URLSearchParams({ select, ...query });
    const headers = { apikey: key };
    if (key.split('.').length === 3) headers.Authorization = `Bearer ${key}`;
    if (body) Object.assign(headers, { 'Content-Type': 'application/json', Prefer: 'return=representation' });
    const response = await fetch(target, {
      method, headers, body: body ? JSON.stringify(body) : undefined,
      redirect: 'error', signal: AbortSignal.timeout(15_000),
    });
    requireValue(response.ok, `Supabase ${method} failed with HTTP ${response.status}`);
    const rows = await response.json();
    requireValue(Array.isArray(rows), `Unexpected Supabase ${method} response`);
    return rows;
  }

  const query = { id: `in.(${batch.map(row => row.id).join(',')})` };
  const stored = await request(query);
  const reviewed = batch.map((row) => {
    const current = stored.find(match => match.id === row.id);
    requireValue(current && identity.every(field => row[field] === current[field]) && row.score === scoreKey(current.result_score), `Fixture does not match row ${row.id}; batch stopped`);
    const status = current.rating === null ? 'eligible' : Number(current.rating) === row.rating ? 'already_filled' : 'conflict';
    return { row, current, status };
  });
  requireValue(!write || reviewed.every(item => item.status !== 'conflict'), 'A row already has a different rating; batch stopped');

  if (write) {
    for (const item of reviewed) {
      if (item.status !== 'eligible') continue;
      const { row, current } = item;
      const exact = Object.fromEntries(identity.map(field => [field, `eq.${current[field]}`]));
      const updated = await request({ ...exact, id: `eq.${row.id}`, result_score: `eq.${current.result_score}`, rating: 'is.null' }, {
        method: 'PATCH', key: writeKey, body: { rating: row.rating },
      });
      requireValue(updated.length === 1 && updated[0].id === row.id && Number(updated[0].rating) === row.rating, `Row ${row.id} changed during the run; stopped. Rerun a dry run to see which ratings were applied.`);
      item.status = 'applied';
    }
    const saved = await request(query);
    requireValue(reviewed.every(({ row }) => saved.some(match => match.id === row.id && Number(match.rating) === row.rating)), 'Public Supabase readback did not match this batch');
  }

  console.log(JSON.stringify({ mode: write ? 'write and readback' : 'dry run', rows: reviewed.map(({ row, current, status }) => ({
    ...row, previousRating: current.rating, status,
  })) }, null, 2));
}

try {
  const [batchPath, mode, ...rest] = process.argv.slice(2);
  requireValue(batchPath && !rest.length && (mode === undefined || mode === '--write'), 'Usage: node --env-file=.env scripts/backfill-yamal-ratings.mjs <batch.json> [--write]');
  await run(parseBatch(batchPath), mode === '--write');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
