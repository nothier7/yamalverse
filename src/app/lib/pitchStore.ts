import { gzipSync, gunzipSync } from 'node:zlib';
import { isDeepStrictEqual } from 'node:util';
import { createSupabaseServiceClient } from './supabaseServer.ts';
import { verifiedSnapshot } from './pitchAggregate.ts';
import { replacePublished } from './pitchRevision.ts';
import type { Archive, Match } from './pitchMatches.ts';
import type { Season, Snapshot } from './topRight.ts';

export const bucket = 'top-right-lamine';
const location = (season: Season, file: string) => 'v1/' + season + '/' + file + '.json.gz';

function storage() {
  return createSupabaseServiceClient(45_000).storage.from(bucket);
}

async function read(season: Season, file: string): Promise<unknown> {
  const {data, error} = await storage().download(location(season,file));
  if (error) throw Error('Cannot load '+file+' for '+season+': '+error.message);
  return JSON.parse(gunzipSync(new Uint8Array(await data.arrayBuffer())).toString());
}

async function write(season: Season, file: string, records: unknown) {
  const {error} = await storage().upload(location(season,file), gzipSync(JSON.stringify(records)), {
    contentType:'application/gzip', upsert:true, cacheControl:'0',
  });
  if (error) throw Error('Cannot store ' + file + ': '+error.message);
}

export async function readArchive(season: Season): Promise<Archive> {
  const archive = await read(season, 'matches') as Archive;
  if (archive.version !== 1 || archive.season !== season || !Array.isArray(archive.matches)) {
    throw Error('Invalid match archive');
  }
  return archive;
}

// Both league scopes come from one publication even if a refresh runs during the export.
export function readPublished(season: Season) {
  return read(season, 'published');
}

export async function readSnapshot(season: Season, liga: boolean): Promise<Snapshot> {
  const snapshots = await readPublished(season) as { all: Snapshot; liga: Snapshot };
  const snapshot = liga ? snapshots.liga : snapshots.all;
  if (snapshot.season !== season || !Array.isArray(snapshot.players) || !snapshot.matches) {
    throw Error('Invalid season snapshot');
  }
  return snapshot;
}

async function writeArchive(season: Season, matches: Match[]) {
  await write(season, 'matches', { version:1, season, matches } satisfies Archive);
}

export async function saveArchive(season: Season, matches: Match[]) {
  await replacePublished(() => writeArchive(season, matches));
}

export async function publish(season: Season, matches: Match[], mode: 'replace' | 'reconcile' = 'replace') {
  const all = verifiedSnapshot(matches,season);
  const liga = verifiedSnapshot(matches,season,true);
  const snapshots = { all, liga };
  // A failed second upload leaves the verified archive ahead of the public stats.
  // Match counts cannot identify corrections, including changes only visible in La Liga.
  const changed = mode === 'replace' || !isDeepStrictEqual(await readPublished(season), snapshots);
  await replacePublished(async () => {
    if (mode === 'replace') await writeArchive(season, matches);
    await write(season, 'published', snapshots);
    if (!isDeepStrictEqual(await readPublished(season), snapshots)) {
      throw Error('Top Right publication readback did not match both scopes');
    }
  }, changed);
  return { matches: all.matches, cutoff: all.cutoff, exclusions: all.exclusions };
}
