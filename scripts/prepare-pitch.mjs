import { createHash } from 'node:crypto';
import { lstat, readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { publishedPitch } from '../src/app/lib/publishedPitch.ts';
import { seasons } from '../src/app/lib/topRight.ts';

const file = '.yv-pitch.json';
const version = 1;
const keys = Object.keys(seasons);

// Only these four projections may cross the trust boundary. Hash content, not
// export time: an unchanged refresh should not force another staging build.
export function pitchProjection(input) {
  const snapshots = {};
  for (const season of keys) {
    const source = input?.[season];
    snapshots[season] = {
      all: publishedPitch(source?.all, season, false),
      liga: publishedPitch(source?.liga, season, true),
    };
  }
  const digest = createHash('sha256').update(JSON.stringify(snapshots)).digest('hex');
  return { digest, snapshots };
}

export async function exportPitch(read, now = Date.now) {
  const checked = now();
  const sources = await Promise.all(keys.map(async season => [season, await read(season)]));
  const { digest, snapshots } = pitchProjection(Object.fromEntries(sources));
  return { version, checked, digest, snapshots };
}

export function verifyPitch(input, now = Date.now()) {
  if (input?.version !== version || !Number.isSafeInteger(input.checked) ||
      input.checked > now || now - input.checked >= 86400000) throw Error('Missing or expired Top Right export');
  const result = pitchProjection(input.snapshots);
  if (input.digest !== result.digest) throw Error('Top Right export changed');
  return result;
}

export async function readPitchFile() {
  const stat = await lstat(file);
  if (!stat.isFile() || stat.size > 4_000_000) throw Error('Invalid Top Right export');
  return verifyPitch(JSON.parse(await readFile(file, 'utf8')));
}

// This is the only operation that imports the private store. CI runs it in
// the trusted refresh job; archive planning and builds need no credentials.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv[2] !== 'export') throw Error('Expected export');
    const { readPublished } = await import('../src/app/lib/pitchStore.ts');
    const result = await exportPitch(readPublished);
    const stat = await lstat(file).catch(error => {
      if (error.code !== 'ENOENT') throw error;
    });
    if (stat && !stat.isFile()) throw Error('Invalid output');
    await writeFile(file, JSON.stringify(result), { mode: 0o600 });
    console.info('Verified published Top Right aggregates for', keys.join(', '));
  } catch {
    console.error('Unable to export Top Right. Check both published seasons and storage access.');
    process.exitCode = 1;
  }
}
