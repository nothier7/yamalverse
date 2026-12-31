import { archiveMarker } from './page-revisions.mjs';
import { publishReplica, readReplica, sourceSnapshot } from './match-replica.mjs';

// Only the Next render path uses this adapter. Explicit no-store would
// switch a static page to dynamic during regeneration. Next's default
// runtime fetch is uncached; keep each timeout signal so the two revision
// checks around a snapshot copy cannot be memoized into a single read.
function renderFetch(url, options) {
  return fetch(url, { ...options, cache: undefined });
}

// A Worker isolate can retain public values, never a binding, response or
// in-flight promise from another request. D1 shares the copy across locations.
export function createPublicReader({
  marker = archiveMarker, read = readReplica, copy = sourceSnapshot, publish = publishReplica, now = Date.now,
} = {}) {
  let last;
  let sequence = 0;
  return async function load(db, settings) {
    const started = now();
    const project = settings.NEXT_PUBLIC_SUPABASE_URL;
    if (!db || project !== 'https://sormrbqsyjhwiszzysbg.supabase.co' && project !== 'https://sormrbqsyjhwiszzysbg.supabase.co/') return null;
    if (last && started >= last.at && started - last.at < 300_000) return last.rows;
    const request = ++sequence;
    let revision = await marker(settings, renderFetch);
    if (!revision) return null;
    let rows = last?.revision === revision ? last.rows : null;
    let published = last?.revision === revision && last.published;
    if (!rows) {
      try {
        rows = await read(db, revision);
        published = !!rows;
      } catch {
        console.warn('Match replica read unavailable; fetching verified source snapshot');
      }
    }
    if (!rows) {
      // Imports and in-place corrections both rotate the marker. A racing
      // correction must not publish new rows under the previous identity.
      const fresh = await copy(settings, renderFetch);
      revision = fresh.revision;
      rows = fresh.rows;
    }
    if (!published) {
      try {
        await publish(db, revision, rows);
        published = true;
      } catch {
        // The origin already verified the rows. Retry D1 on the next marker
        // check without downloading the archive again.
        console.warn('Match replica publish unavailable; using verified source snapshot');
      }
    }
    if (last && last.request > request) return last.rows;
    if (now() - started >= 300_000) return null;
    last = { at: started, revision, rows, request, published };
    return rows;
  };
}

export const readPublicMatches = createPublicReader();
