import { legacyEngagement, readEngagement } from '../../lib/engagement';
import { SITE_ORIGIN } from '../../lib/siteOrigin';
import { clientAddress, isProduction } from '../../lib/hosting';
import { createSupabaseServiceClient } from '../../lib/supabaseServer';

// Per-instance backstop. Expire buckets together; addresses never reach storage.
let minute = 0;
const counts = new Map<string, number>();

export async function POST(request: Request) {
  const url = new URL(request.url);
  if (!isProduction() || request.headers.get('origin') !== SITE_ORIGIN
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
  const address = clientAddress(request.headers);
  const used = counts.get(address) ?? 0;
  if (used >= 60 || counts.size >= 5000) return new Response(null, { status: 429 });
  counts.set(address, used + 1);
  const db = createSupabaseServiceClient();
  // Each retry drops one unsupported dimension, first action then surface.
  for (let current = event, attempt = 0; attempt < 3; attempt++) {
    const { error } = await db.rpc('record_engagement', {
      p_action: current.action, p_surface: current.surface,
    });
    if (!error) return new Response(null, { status: 204 });
    const retry = error.code === '23514' && legacyEngagement(current);
    if (!retry) break;
    current = retry;
  }
  return new Response(null, { status: 503 });
}
