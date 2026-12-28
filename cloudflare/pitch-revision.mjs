export const pitchProof = '/revision/pitch';
const lifetime = 300_000;
const maxAge = 86_400_000;

// The aggregate export can change without a new fixture or match revision.
// Cache only agreement with this build, never the runner or Storage payload.
export async function pitchDeadline({ manifest, settings, cache, cacheKey, ctx, request = fetch, now }) {
  const expected = manifest.pitchDigest;
  if (typeof expected !== 'string' || !/^[a-f0-9]{64}$/.test(expected)) return 0;
  const key = cacheKey(pitchProof);
  const start = now();
  const hit = await cache.match(key);
  const until = Number(hit?.headers.get('x-yv-until'));
  if (Number.isSafeInteger(until) && until > start && until <= start + lifetime &&
      await hit.text() === expected && now() < until) return until;

  const deadline = await publishedDeadline(expected, settings, request, now);
  if (!deadline) return 0;
  const ttl = Math.floor((deadline - now()) / 1000);
  if (ttl > 0) ctx.waitUntil(cache.put(key, new Response(expected, { headers: {
    'Cache-Control': 'public, max-age=' + ttl, 'X-YV-Until': String(deadline),
  } })).catch(() => console.warn('Pitch revision cache write failed')));
  return deadline;
}

// CI must verify the live digest even if its cached export is still young.
export async function publishedDeadline(expected, settings, request = fetch, now = Date.now) {
  const start = now();
  const { NEXT_PUBLIC_SUPABASE_URL: origin, NEXT_PUBLIC_SUPABASE_ANON_KEY: apikey } = settings;
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(origin) || !apikey) return 0;
  const url = new URL('/rest/v1/yamal_pitch_revision?select=digest,checked&singleton=eq.true', origin);
  const response = await request(url, {
    redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(3000),
    headers: { apikey, accept: 'application/json' },
  });
  if (response.status !== 200 || !/^application\/json(?:;|$)/i.test(response.headers.get('content-type'))) {
    await response.body?.cancel();
    return 0;
  }
  const rows = await response.json();
  if (!Array.isArray(rows) || rows.length !== 1 || rows[0]?.digest !== expected) return 0;
  const { checked } = rows[0];
  const finished = now();
  if (!Number.isSafeInteger(checked) || checked < 0 || checked > finished || finished < start) return 0;
  const deadline = Math.min(start + lifetime, checked + maxAge);
  if (finished >= deadline) return 0;
  return deadline;
}
