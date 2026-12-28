import { createSupabaseServiceClient } from './supabaseServer.ts';

const table = 'yamal_pitch_revision';
const fields = 'singleton,digest,checked';
const uploading = '0'.repeat(64);
const unverified = 'f'.repeat(64);
const lease = 300_000;

type Proof = { singleton: true; digest: string; checked: number };

// Readers capture this BEFORE exporting either season. Another process
// changing the row during the export makes the conditional write fail.
export async function currentRevision(now: number, writer = false): Promise<Proof | null> {
  const { data, error } = await createSupabaseServiceClient().from(table)
    .select(fields).eq('singleton', true).maybeSingle();
  if (error || (data && (!Number.isSafeInteger(data.checked) ||
      (data.digest === uploading && (!writer || now < data.checked + lease))))) {
    throw Error('Top Right revision unavailable or publication in progress');
  }
  return data;
}

export async function replaceRevision(before: Proof | null, digest: string, checked: number) {
  const proof: Proof = { singleton: true, digest, checked };
  const target = createSupabaseServiceClient().from(table);
  const write = before ? target.update(proof).eq('singleton', true).eq('checked', before.checked)
    .eq('digest', before.digest) : target.insert(proof);
  const { data, error } = await write.select(fields).single();
  if (error || data?.singleton !== true || data.digest !== digest || data.checked !== checked) {
    throw Error('Top Right revision changed during publication');
  }
  return proof;
}

// Neither sentinel is a serving proof. Even a lost upload response must
// invalidate the old build; only a fresh, verified two-season export can
// re-enable it. An interrupted writer stops blocking retries after 5 minutes.
export async function replacePublished(upload: () => Promise<void>, changed = true, now = Date.now) {
  const previous = await currentRevision(now(), true);
  // Only a writer which reconciled the public data can recover an expired
  // upload. A proof-only retry must never assume a stalled write completed.
  if (!changed && previous?.digest !== uploading) return;
  const start = now();
  const pending = await replaceRevision(previous, uploading, start);
  await upload();
  await replaceRevision(pending, unverified, Math.max(start + 1, now()));
}
