import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { loadImage } from '@napi-rs/canvas';
import { strToU8, zipSync } from 'fflate';
import Stripe from 'stripe';
import { billingConfig, subscription } from '../src/app/lib/studioBillingStripe.ts';
import { brandSkin } from '../src/app/lib/studioBrand.ts';
import { packPath } from '../src/app/lib/studioDelivery.ts';
import { verifiedDrops } from '../src/app/lib/studioDrops.ts';
import { studioPack } from '../src/app/lib/studioPack.ts';
import { readKit } from '../src/app/lib/studioWorkspace.ts';
import { createSupabaseServiceClient } from '../src/app/lib/supabaseServer.ts';
import { messiArchive } from '../src/app/lib/messiArchive.ts';
import { ronaldoArchive } from '../src/app/lib/ronaldoArchive.ts';
import { comparisonPack } from './comparison-pack.mjs';
import { encode, loadFont } from './render-comparisons.mjs';

const bucket = 'creator-packs';
const maxBytes = 50_000_000;
const archive = { messi: messiArchive, ronaldo: ronaldoArchive };

async function rows(query) {
  const { data, error } = await query.abortSignal(AbortSignal.timeout(10000));
  if (error || !Array.isArray(data)) throw Error('Unavailable data');
  return data;
}

async function latest(db) {
  const log = [];
  for (;;) {
    const page = await rows(db.from('yamal_matches').select('id,date,type,opponent,goals,assists,minutes')
      .order('date').order('id').range(log.length, log.length+499));
    log.push(...page);
    if (page.length<500) break;
  }
  const [drop] = verifiedDrops(log);
  if (!drop) throw Error('No verified fixture');
  return { drop, data:{ yamal:log.slice(0,drop.games), archive } };
}

async function privateStorage(db) {
  const { data, error } = await db.storage.getBucket(bucket);
  if (error || data?.id!==bucket || data.public!==false ||
    data.file_size_limit!==maxBytes || data.allowed_mime_types?.length!==1 ||
    data.allowed_mime_types[0]!=='application/zip') throw Error('Unexpected storage settings');
  return db.storage.from(bucket);
}

async function exists(store, path) {
  const [owner,id,name] = path.split('/');
  const { data, error } = await store.list(owner+'/'+id,{ search:name, limit:2 });
  if (error || !Array.isArray(data)) throw Error('Storage check failed');
  return data.some(item=>item.name===name);
}

// The encoder writes a verified fast-start MP4. Never use an account value in a
// filename, pass credentials to ffmpeg, or leave a partial movie for the next job.
async function video(clip, options) {
  const work = await mkdtemp(join(tmpdir(),'creator-pack-'));
  try {
    const path = join(work,'clip.mp4');
    await encode(clip,path,options);
    if ((await stat(path)).size>maxBytes) throw Error('Video too large');
    return await readFile(path);
  } finally {
    await rm(work,{recursive:true,force:true});
  }
}

async function creatorArchive({ fixture, clips, kit, render = video }) {
  const { locale, brand } = kit;
  const logo = brand.logo ? await loadImage(Buffer.from(brand.logo.split(',')[1],'base64')) : null;
  const skin = brandSkin({brand,pro:true,logo});
  const files = {};
  const captions = [];
  let total = 0;
  for (const [i,clip] of fixture.clips.entries()) {
    const file = clip.slug+'.mp4';
    const { post } = clips[i];
    files[file] = await render(clip,{locale,skin});
    total += files[file].length;
    if (!files[file].length || total>maxBytes) throw Error('Invalid movie size');
    captions.push([file,post.caption,post.url].join('\n'));
  }
  files['captions.txt'] = strToU8(captions.join('\n\n')+'\n');
  const zip = zipSync(files,{level:0});
  if (zip.length>maxBytes) throw Error('Pack too large');
  return zip;
}

async function paidCustomer({db,stripe,config}, userId) {
  const billing = await rows(db.from('creator_billing').select('user_id,customer_id,livemode,revision')
    .eq('user_id',userId).eq('livemode',config.live));
  if (!billing.length) return null;
  const [row] = billing;
  if (billing.length!==1 || row.user_id!==userId || row.livemode!==config.live ||
    !/^cus_\w+$/.test(row.customer_id) || !row.revision) throw Error('Invalid owner');
  const { paidUntil } = await subscription(stripe,config,row.customer_id);
  return paidUntil>Date.now()/1000 ? {...row,paidUntil} : null;
}

async function deliver(job, userId) {
  const { db, drop, data, fixture, store, render } = job;
  async function firstKit() {
    const kits = await rows(db.from('creator_kits').select('user_id,slot,name,brand,locale')
      .eq('user_id',userId).eq('slot',1));
    if (!kits.length) return null;
    const {user_id,...settings} = kits[0];
    const kit = readKit(settings);
    if (kits.length!==1 || user_id!==userId || kit?.slot!==1) throw Error('Invalid delivery kit');
    return kit;
  }
  const kit = await firstKit();
  if (!kit) return false;
  const path = packPath(userId,kit,drop);
  if (await exists(store,path)) return false;
  const owner = await paidCustomer(job,userId);
  if (!owner) return false;

  const clips = studioPack(data,drop,kit.locale);
  if (!clips || clips.length!==3 || !clips.every((view,i)=>isDeepStrictEqual(view.film,fixture.clips[i].film)))
    throw Error('Unexpected comparison cutoff');
  const zip = await creatorArchive({fixture,clips,kit,render});

  // Rendering can outlast a grant. Re-resolve the match, plan, ownership and
  // kit; a subsequent edit also changes the only key the download API accepts.
  const [active,current,verified,destination] = await Promise.all([
    paidCustomer(job,userId), firstKit(), latest(db), privateStorage(db),
  ]);
  if (!current || !active || active.paidUntil<=Date.now()/1000 ||
    active.customer_id!==owner.customer_id || active.revision!==owner.revision ||
    packPath(userId,current,verified.drop)!==path) return false;
  const { error } = await destination.upload(path,zip,{
    contentType:'application/zip',cacheControl:'0',upsert:false,
  });
  if (!error) return true;
  if (await exists(destination,path)) return false;
  throw Error('Upload failed');
}

export async function runCreatorPacks({db,stripe,config,render}) {
  const [{drop,data},store] = await Promise.all([latest(db),privateStorage(db)]);
  const fixture = comparisonPack(drop.id);
  if (fixture.date!==drop.date || fixture.games!==drop.games) throw Error('Unverified cutoff');
  const summary = {published:0,skipped:0,failed:0};
  let after;
  for (;;) {
    let query = db.from('creator_kits').select('user_id').eq('slot',1).order('user_id').limit(50);
    if (after) query = query.gt('user_id',after);
    const owners = await rows(query);
    for (const {user_id:userId} of owners) {
      try {
        const done = await deliver({db,stripe,config,render,drop,data,fixture,store},userId);
        summary[done?'published':'skipped']++;
      } catch {
        summary.failed++;
      }
    }
    if (owners.length<50) return summary;
    after = owners.at(-1).user_id;
  }
}

export function workerConfig(env) {
  if (env.GITHUB_ACTIONS==='true' || env.VERCEL==='1') return null;
  return env.STUDIO_CREATOR_PACKS_ENABLED==='true' ? billingConfig(env) : null;
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  try {
    const config = workerConfig(process.env);
    if (!config || process.argv.length!==2) throw Error('Worker disabled');
    loadFont();
    const summary = await runCreatorPacks({
      config, db:createSupabaseServiceClient(),
      stripe:new Stripe(config.key,{timeout:5000,maxNetworkRetries:1}),
    });
    process.stdout.write(JSON.stringify(summary)+'\n');
    if (summary.failed) process.exitCode = 1;
  } catch {
    process.stderr.write('Private pack worker unavailable. Check configuration and prerequisites.\n');
    process.exitCode = 1;
  }
}
