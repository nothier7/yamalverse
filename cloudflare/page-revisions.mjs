// Both the build and the Worker read the same public PostgREST representation.
// A row may be corrected without adding a game or changing the latest score.
export async function publicRows(settings, id, request = fetch) {
  const url = new URL('/rest/v1/yamal_matches', settings.NEXT_PUBLIC_SUPABASE_URL);
  url.searchParams.set('select', '*');
  if (id) url.searchParams.set('id', 'eq.' + id);
  else url.searchParams.set('order', 'id.desc');
  const response = await request(url, {
    // Workerd supports manual redirects on all compatibility dates. Reject
    // every non-200 below; never forward the public API key to another host.
    redirect: 'manual',
    signal: AbortSignal.timeout(5000),
    headers: { apikey: settings.NEXT_PUBLIC_SUPABASE_ANON_KEY, accept: 'application/json' },
  });
  if (response.status !== 200 || !response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('Cannot verify public match data');
  }
  return response;
}

export async function fingerprint(bytes) {
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hash), n => n.toString(16).padStart(2, '0')).join('');
}

export function rowFingerprint(row) {
  return fingerprint(new TextEncoder().encode(JSON.stringify(row)));
}

export async function liveRevision(settings, id, request) {
  const response = await publicRows(settings, id, request);
  // Hash the aggregate in native code without parsing and reserializing 200+ rows.
  if (!id) return fingerprint(await response.arrayBuffer());
  const rows = await response.json();
  if (!Array.isArray(rows) || rows.length !== 1 || rows[0]?.id !== id) {
    throw new Error('Match missing or mismatched');
  }
  return rowFingerprint(rows[0]);
}
