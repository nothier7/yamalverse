// Preflight every reviewed fixture before writing any changes.
import { expectedUpdates } from './expected-evidence.mjs';
import { recoveryFields } from './recovery-fields.mjs';
import assert from 'node:assert/strict';
import { validateSupplement } from './validate-supplement.mjs';
import shots from './backfills/reviewed-corrections-006.json' with { type: 'json' };
import original from './backfills/reviewed-corrections-001.json' with { type: 'json' };
import recovered from './backfills/reviewed-corrections-002.json' with { type: 'json' };
import touches from './backfills/reviewed-corrections-003.json' with { type: 'json' };
import defense from './backfills/reviewed-corrections-005.json' with { type: 'json' };
import progression from './backfills/reviewed-corrections-004.json' with { type: 'json' };

const flags = process.argv.slice(2);
assert.ok(flags.every(flag => ['--write', '--supplemental', '--recoveries', '--defense', '--expected'].includes(flag)) && new Set(flags).size === flags.length,
  'Use --supplemental for additional stats; omit --write for a dry run');
const write = flags.includes('--write');
const supplement = flags.includes('--supplemental');
const recoveries = flags.includes('--recoveries');
const defensive = flags.includes('--defense');
const expected = flags.includes('--expected');
assert.ok([supplement, recoveries, defensive, expected].filter(Boolean).length <= 1, 'Choose a single backfill');
const updates = expected ? expectedUpdates() : defensive ? defense : recoveries ? await recoveryStats() : supplement ? await supplementalStats() : [...original, ...recovered, ...touches, ...progression, ...shots];
const readKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const writeKey = write && process.env.SUPABASE_SERVICE_ROLE_KEY;
assert.ok(readKey && (!write || writeKey), 'Missing Supabase configuration');
const url = new URL('/rest/v1/yamal_matches', process.env.NEXT_PUBLIC_SUPABASE_URL);
assert.ok(url.protocol === 'https:' && url.hostname.endsWith('.supabase.co'), 'Unexpected project URL');

const allowed = new Set(expected ? ['fotmob_xg', 'fotmob_npxg', 'fotmob_xa', 'expected_source_url'] : defensive ? ['tackles', 'interceptions', 'blocks'] : recoveries ? ['ball_recoveries', 'ball_recoveries_source_url'] : supplement ? ['big_chances_created', 'key_passes', 'duels_won', 'duels_attempted', 'fouls_drawn',
  'crosses_completed', 'crosses_attempted', 'penalties_won']
  : ['round', 'location', 'minutes', 'passes_completed', 'passes_attempted', 'progressive_passes', 'progressive_carries',
  'pass_completion_pct', 'touches', 'shots_total', 'shots_on_target', 'take_ons_successful', 'take_ons_attempted']);
const matches = (row, values) => Object.entries(values).every(([key, value]) => row[key] === value);

async function recoveryStats() {
  const { default: reports } = await import('./backfills/recoveries-fotmob.json', { with: { type: 'json' } });
  assert.equal(new Set(reports.map(r => r.url)).size, reports.length, 'Duplicate recovery report');
  return reports.map(({ id, date, team, opponent, competition, score, ball_recoveries, url }) => ({
    id, date, team, opponent, competition, score, sources: [url],
    before: { ball_recoveries: null, ball_recoveries_source_url: null },
    after: recoveryFields(ball_recoveries, url),
  }));
}

async function supplementalStats() {
  const { supplementalReports } = await import('./backfills/supplements.mjs');
  return supplementalReports.map(report => {
    validateSupplement(report);
    const { id, date, team, opponent, competition, score, stats, sources, check = {} } = report;
    const fields = Object.keys(stats);
    const before = Object.fromEntries(fields.map(key => [key, null]));
    return { id, date, team, opponent, competition, score, sources, check, before, after: stats };
  });
}

async function request(filter, patch) {
  const target = new URL(url);
  target.search = new URLSearchParams({select: '*', ...filter});
  const key = patch ? writeKey : readKey;
  const headers = {apikey: key};
  if (key.split('.').length === 3) headers.Authorization = 'Bearer ' + key;
  if (patch) Object.assign(headers, {'Content-Type':'application/json', Prefer:'return=representation'});
  const response = await fetch(target, {
    headers, method: patch ? 'PATCH' : 'GET', body: patch && JSON.stringify(patch),
    redirect: 'error', signal: AbortSignal.timeout(15000),
  });
  assert.ok(response.ok, 'Supabase HTTP ' + response.status);
  return response.json();
}

const ids = [...new Set(updates.map(item => item.id))];
const fields = updates.flatMap(item => Object.keys(item.after).map(key => item.id + ':' + key));
assert.equal(new Set(fields).size, fields.length, 'Overlapping corrections for the same match field');
const read = () => request({id:'in.(' + ids.join(',') + ')'});
const rows = await read();
const pending = [];
for (const {id, team, date, opponent, competition, score, before, after, check = {}, sources} of updates) {
  const row = rows.find(row => row.id === id);
  const keys = Object.keys(after);
  assert.ok(row && row.result_score.replace('–', '-') === score, 'Wrong score or missing #' + id);
  const fixture = {id, team, date, opponent, competition, result_score:row.result_score, ...check};
  assert.ok(matches(row,fixture), 'Fixture or dependencies changed: #' + id);
  if (supplement) {
    assert.ok(row.advanced_stats_source_url, 'Existing evidence required for #' + id);
    fixture.advanced_stats_source_url = row.advanced_stats_source_url;
  }
  assert.deepEqual(keys.sort(), Object.keys(before).sort());
  assert.ok(keys.length && keys.every(k => allowed.has(k)) && sources.length, 'Unreviewed patch: #' + id);
  if (matches(row,after)) continue;
  assert.ok(matches(row,before), 'Previous values changed: #' + id);
  const filter = Object.fromEntries(Object.entries({...fixture,...before}).map(([k,v])=>[k, v === null ? 'is.null' : 'eq.'+v]));
  pending.push({id, filter, after});
}
console.log(write ? 'Saving verified corrections:' : 'Dry run:', [...new Set(pending.map(p => p.id))]);
if (supplement) console.log('Pending fields:', pending.reduce((n, item) => n + Object.keys(item.after).length, 0));
if (write) {
  for (const {id,filter,after} of pending) {
    const result = await request(filter, after);
    assert.ok(result.length === 1 && result[0].id === id && matches(result[0],after), 'Conflict: #' + id);
  }
  const saved = await read();
  for (const {id,after} of updates) {
    assert.ok(saved.some(row=>row.id === id && matches(row,after)), 'Readback failed: #' + id);
  }
  console.log('Confirmed via public read:', ids.length);
}
