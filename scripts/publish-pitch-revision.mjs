import { isDeepStrictEqual } from 'node:util';
import { createClient } from '@supabase/supabase-js';
import { readPublished } from '../src/app/lib/pitchStore.ts';
import { currentRevision, replaceRevision } from '../src/app/lib/pitchRevision.ts';
import { exportPitch } from './prepare-pitch.mjs';

const table = 'yamal_pitch_revision';
const fields = 'singleton,digest,checked';

// Only the protected runner calls this after refresh. Read the actual public
// projections: neither a fixture count nor a changed cutoff proves freshness.
export async function publishPitchRevision(read = readPublished, now = Date.now) {
  if (process.env.PUBLISH_PITCH_REVISION !== 'true') return;
  try {
    const before = await currentRevision(now());
    const { digest, checked } = await exportPitch(read, now);
    const reader = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      { auth: { persistSession: false, autoRefreshToken: false } });
    const proof = await replaceRevision(before, digest, checked);
    const visible = await reader.from(table).select(fields).single();
    if (visible.error || !isDeepStrictEqual(visible.data, proof)) throw Error();
  } catch {
    throw Error('Top Right revision publication or public verification failed.');
  }
}
