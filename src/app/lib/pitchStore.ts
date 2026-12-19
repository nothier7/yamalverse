import { gzipSync, gunzipSync } from 'node:zlib';
import { createSupabaseServiceClient } from './supabaseServer.ts';
import { verifiedSnapshot } from './pitchAggregate.ts';
import type { Archive, Match } from './pitchMatches.ts';
import type { Season, Snapshot } from './topRight.ts';

export const bucket = 'top-right-lamine';
const location = (season: Season, file: string) => 'v1/' + season + '/' + file + '.json.gz';

function storage() {
  return createSupabaseServiceClient().storage.from(bucket);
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

export async function readSnapshot(season: Season, liga: boolean): Promise<Snapshot> {
  const snapshots = await read(season, 'published') as { all: Snapshot; liga: Snapshot };
  const snapshot = liga ? snapshots.liga : snapshots.all;
  if (snapshot.season !== season || !Array.isArray(snapshot.players) || !snapshot.matches) {
    throw Error('Invalid season snapshot');
  }
  return snapshot;
}

export async function saveArchive(season: Season, matches: Match[]) {
  await write(season, 'matches', { version:1, season, matches } satisfies Archive);
}

export async function publish(season: Season, matches: Match[]) {
  const all = verifiedSnapshot(matches,season);
  const liga = verifiedSnapshot(matches,season,true);
  // Both scopes go live in one upload; a failed refresh leaves the earlier snapshot readable.
  await write(season, 'published', { all, liga });
  await saveArchive(season,matches);
  return { matches: all.matches, cutoff: all.cutoff, exclusions: all.exclusions };
}
