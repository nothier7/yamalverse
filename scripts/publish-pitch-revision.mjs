import { isDeepStrictEqual } from 'node:util';
import { createClient } from '@supabase/supabase-js';
import { readPublished } from '../src/app/lib/pitchStore.ts';
import { createSupabaseServiceClient } from '../src/app/lib/supabaseServer.ts';
import { exportPitch } from './prepare-pitch.mjs';

const table = 'yamal_pitch_revision';
const fields = 'singleton,digest,checked';

// Only the protected runner calls this after refresh. Read the actual public
// projections: neither a fixture count nor a changed cutoff proves freshness.
export async function publishPitchRevision(read = readPublished, now = Date.now) {
  if (process.env.PUBLISH_PITCH_REVISION !== 'true') return;
  try {
    const { digest, checked } = await exportPitch(read, now);
    const proof = { singleton: true, digest, checked };
    const reader = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      { auth: { persistSession: false, autoRefreshToken: false } });
    const saved = await createSupabaseServiceClient().from(table)
      .upsert(proof, { onConflict: 'singleton' }).select(fields).single();
    if (saved.error || !isDeepStrictEqual(saved.data, proof)) throw Error();
    const visible = await reader.from(table).select(fields).single();
    if (visible.error || !isDeepStrictEqual(visible.data, proof)) throw Error();
  } catch {
    throw Error('Top Right revision publication or public verification failed.');
  }
}
