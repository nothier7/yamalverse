import { archiveMarker } from './page-revisions.mjs';
import { publishReplica, readReplica, sourceSnapshot } from './match-replica.mjs';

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
    let revision = await marker(settings);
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
      const fresh = await copy(settings);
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
