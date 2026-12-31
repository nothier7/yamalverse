import { archiveMarker, publicRows } from './page-revisions.mjs';

const revisionPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const encoder = new TextEncoder();

// Copy only the reviewed public schema. A new column needs explicit review,
// even when an anonymous API client can already see it.
export const matchColumns = Object.freeze([
  'id', 'date', 'season', 'year', 'competition', 'type', 'opponent', 'location', 'goals', 'assists',
  'minutes', 'day', 'round', 'start', 'position', 'penalty_goals', 'penalty_attempts', 'shots_total',
  'shots_on_target', 'touches', 'passes_completed', 'passes_attempted', 'pass_completion_pct', 'tackles',
  'interceptions', 'blocks', 'xg', 'npxg', 'xa', 'progressive_passes', 'progressive_carries',
  'take_ons_attempted', 'take_ons_successful', 'yellow_cards', 'red_cards', 'team', 'result_outcome',
  'result_score', 'motm', 'rating', 'key_passes', 'big_chances_created', 'duels_won', 'duels_attempted',
  'fouls_drawn', 'penalties_won', 'crosses_completed', 'crosses_attempted', 'advanced_stats_source_url',
  'pitchapi_match_id', 'pitchapi_progressive_passes', 'pitchapi_progressive_carries', 'ball_recoveries',
  'ball_recoveries_source_url', 'fotmob_xg', 'fotmob_npxg', 'fotmob_xa', 'expected_source_url',
]);
const columns = new Set(matchColumns);

function validRows(rows) {
  return Array.isArray(rows) && rows.length > 0 && rows.every((row, index) =>
    Number.isSafeInteger(row?.id) && row.id > 0 && (!index || row.id < rows[index - 1].id) &&
    Object.keys(row).length === columns.size && Object.keys(row).every(key => columns.has(key) &&
      (row[key] === null || typeof row[key] === 'string' || typeof row[key] === 'boolean' || Number.isFinite(row[key]))));
}

export async function sourceSnapshot(settings, request = fetch) {
  const project = /^https:\/\/([a-z0-9]+)\.supabase\.co\/?$/.exec(settings.NEXT_PUBLIC_SUPABASE_URL)?.[1];
  const key = settings.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  let anonymous = /^sb_publishable_[\w-]+$/.test(key);
  if (!anonymous && /^[\w-]+\.[\w-]+\.[\w-]+$/.test(key)) {
    try {
      const claims = JSON.parse(atob(key.split('.')[1].replaceAll('-', '+').replaceAll('_', '/')));
      anonymous = claims.role === 'anon' && claims.ref === project;
    } catch { /* reject malformed credentials before making a request */ }
  }
  if (!project || !anonymous) throw Error('Expected public Supabase settings');
  const revision = await archiveMarker(settings, request);
  if (!revision) throw Error('Missing match revision');
  const response = await publicRows(settings, null, (url, options) => request(url, {
    ...options, cache: 'no-store', headers: { ...options.headers, Prefer: 'count=exact' },
  }));
  const rows = await response.json();
  if (!validRows(rows) || response.headers.get('content-range') !== '0-' + (rows.length - 1) + '/' + rows.length) {
    throw Error('Incomplete or unreviewed match archive');
  }
  if (revision !== await archiveMarker(settings, request)) throw Error('Match revision changed during copy');
  return { revision, rows };
}

// Hash the revision as well as the representation: a valid old payload
// attached to a new marker is not a valid read. D1 caps each row at 2 MB.
async function checksum(revision, payload) {
  const bytes = encoder.encode(revision + ':' + payload);
  if (bytes.length > 1_900_000) throw Error('Match snapshot exceeds replica size budget');
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hash), n => n.toString(16).padStart(2, '0')).join('');
}

export async function encodeReplica(revision, rows) {
  if (!revisionPattern.test(revision) || !validRows(rows)) throw Error('Invalid public match snapshot');
  const payload = JSON.stringify(rows);
  return { revision, payload, digest: await checksum(revision, payload), count: rows.length };
}

export async function readReplica(db, revision) {
  if (!db || !revisionPattern.test(revision)) return null;
  const result = await db.prepare(
    'SELECT payload, digest, row_count FROM match_snapshots WHERE revision = ?'
  ).bind(revision).first();
  if (!result || typeof result.payload !== 'string' || result.digest !== await checksum(revision, result.payload)) return null;
  const rows = JSON.parse(result.payload);
  return validRows(rows) && rows.length === result.row_count ? rows : null;
}

// No mutable "current" pointer. Readers always supply a source revision.
// Keep a few prior copies for in-flight requests, not unbounded history.
export const pruneSnapshots = 'DELETE FROM match_snapshots WHERE rowid NOT IN (SELECT rowid FROM match_snapshots ORDER BY rowid DESC LIMIT 4)';

export async function publishReplica(db, revision, rows) {
  const { payload, digest, count } = await encodeReplica(revision, rows);
  await db.batch([
    db.prepare('INSERT INTO match_snapshots (revision, payload, digest, row_count) VALUES (?, ?, ?, ?) ON CONFLICT(revision) DO NOTHING')
      .bind(revision, payload, digest, count),
    db.prepare(pruneSnapshots),
  ]);
  let stored = await readReplica(db, revision);
  if (!stored) {
    // Only replace a demonstrably corrupt copy, never another valid payload
    // for this revision. Compare again in SQL in case a peer just repaired it.
    const current = await db.prepare('SELECT payload, digest FROM match_snapshots WHERE revision = ?')
      .bind(revision).first();
    if (current && current.digest !== await checksum(revision, current.payload)) {
      await db.prepare('UPDATE match_snapshots SET payload = ?, digest = ?, row_count = ? WHERE revision = ? AND payload = ? AND digest = ?')
        .bind(payload, digest, count, revision, current.payload, current.digest).run();
    }
    stored = await readReplica(db, revision);
  }
  if (JSON.stringify(stored) !== payload) throw Error('Match replica readback mismatch');
}
