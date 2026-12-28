import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { leagues, pitchClient } from '../src/app/lib/pitchClient.ts';
import { fixtures, loadMatch } from '../src/app/lib/pitchMatches.ts';
import { verifiedSnapshot } from '../src/app/lib/pitchAggregate.ts';
import { bucket, publish, readSnapshot } from '../src/app/lib/pitchStore.ts';
import { createSupabaseServiceClient } from '../src/app/lib/supabaseServer.ts';
import { yamalId } from '../src/app/lib/topRight.ts';
import { publishPitchRevision } from './publish-pitch-revision.mjs';

const season = process.argv[2];
if (!['2026','2025'].includes(season)) throw Error('Pass 2026 or 2025 and optionally --publish');
const dir = '.superpowers/pitch-api/';
const api = pitchClient();
async function load(id, name) {
  if (name === 'players') return api('matches/'+id+'/players');
  name = name.replace('/','-');
  return JSON.parse(gunzipSync(await readFile(dir + id + '-' + name + '.gz')).toString());
}
const rows = [];
for (const id of Object.keys(leagues)) {
  const file = await readFile(dir + season + '-' + id + '.json','utf8');
  rows.push(...fixtures(JSON.parse(file), id));
}

const matches = [];
for (const m of rows.sort((a,b)=>a.date.localeCompare(b.date))) {
  try {
    matches.push(await loadMatch(m,name=>load(m.id,name),new Date().toISOString()));
  } catch (e) {
    throw Error(m.id+' '+m.date+' '+e.message);
  }
}
const snapshot = verifiedSnapshot(matches,season);
console.log({season, matches:matches.length, through:snapshot.cutoff, players:snapshot.players.length,
  excluded:snapshot.exclusions,yamal:snapshot.players.find(p=>p.id===yamalId)});
if (process.argv.includes('--publish')) {
  const storage = createSupabaseServiceClient().storage;
  const {data,error} = await storage.getBucket(bucket);
  if (error && error.message !== 'Bucket not found') throw error;
  if (data?.public) throw Error('Expected private storage');
  if (!data) {
    const created = await storage.createBucket(bucket,{public:false});
    if (created.error) throw created.error;
  }
  const existing = await storage.from(bucket).list('v1/'+season);
  if (existing.error) throw existing.error;
  if (existing.data.some(f=>f.name==='published.json.gz')) {
    const before = await readSnapshot(season,false);
    if (before.matches > matches.length || before.cutoff > snapshot.cutoff) throw Error('Older than published data');
  }
  await publish(season,matches);
  const saved = await readSnapshot(season,false);
  if (saved.matches !== matches.length) throw Error('Readback failed');
  await publishPitchRevision();
  console.log('Verified published snapshot',saved.season,saved.matches);
}
