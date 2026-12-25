import { readEngagement } from '../../lib/engagement';
import { SITE_ORIGIN } from '../../lib/siteOrigin';
import { createSupabaseServiceClient } from '../../lib/supabaseServer';

// Per-instance backstop. Expire buckets together; addresses never reach storage.
let minute = 0;
const counts = new Map<string, number>();

export async function POST(request: Request) {
  const url = new URL(request.url);
  if (process.env.VERCEL_ENV !== 'production' || request.headers.get('origin') !== SITE_ORIGIN
      || request.headers.get('sec-fetch-site') !== 'same-origin') {
    return new Response(null, { status: 403 });
  }
  const event = readEngagement(url.searchParams);
  if (!event) return new Response(null, { status: 400 });
  const now = Math.floor(Date.now() / 60000);
  if (now !== minute) {
    counts.clear();
    minute = now;
  }
  const address = request.headers.get('x-real-ip') ?? 'unknown';
  const used = counts.get(address) ?? 0;
  if (used >= 60 || counts.size >= 5000) return new Response(null, { status: 429 });
  counts.set(address, used + 1);
  const { error } = await createSupabaseServiceClient().rpc('record_engagement', {
    p_action: event.action, p_surface: event.surface,
  });
  return new Response(null, { status: error ? 503 : 204 });
}
