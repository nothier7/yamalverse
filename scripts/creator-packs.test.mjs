import assert from 'node:assert/strict';
import test from 'node:test';
import { createCanvas } from '@napi-rs/canvas';
import { unzipSync, strFromU8 } from 'fflate';
import { defaultBrand } from '../src/app/lib/studioBrand.ts';
import { packPath } from '../src/app/lib/studioDelivery.ts';
import { raceCanvas } from '../src/app/comparison/raceCanvas.ts';
import { loadFont } from './render-comparisons.mjs';
import { runCreatorPacks, workerConfig } from './creator-packs.mjs';
import history from './backfills/score-sequences.json' with {type:'json'};

const env = {
  NEXT_PUBLIC_SUPABASE_URL:'http://localhost:54321', NEXT_PUBLIC_SUPABASE_ANON_KEY:'anon',
  SUPABASE_SERVICE_ROLE_KEY:'test', STUDIO_STRIPE_SECRET_KEY:'sk_test_example',
  STUDIO_STRIPE_PRICE_ID:'price_fixture', STUDIO_STRIPE_WEBHOOK_SECRET:'whsec_fixture',
  STUDIO_BILLING_ENABLED:'true', STUDIO_CREATOR_PACKS_ENABLED:'true',
};
const userId = '00000000-0000-4000-8000-000000000001';
const customer = 'cus_test';
const kit = { slot:1, name:'Studio', locale:'fr', brand:{
  ...defaultBrand,handle:'test_creator',template:'broadcast',logo:createCanvas(30,15).toDataURL(),
} };
const verified = history.reports.at(-1);
const path = packPath(userId,kit,{...verified,games:history.reports.length});
const published = { published:1, skipped:0, failed:0 };

function fixture() {
  const objects = new Map();
  const config = workerConfig(env);
  const now = Date.now()/1000;
  const price = { id:config.priceId, livemode:false, currency:'usd', unit_amount:499, billing_scheme:'per_unit',
    transform_quantity:null, custom_unit_amount:null, type:'recurring',
    recurring:{interval:'month',interval_count:1,usage_type:'licensed',trial_period_days:null} };
  const sub = {
    status:'active', customer, livemode:false, collection_method:'charge_automatically', pause_collection:null, trial_end:null,
    items:{data:[{price,quantity:1,current_period_start:now-60,current_period_end:now+3600}]},
    latest_invoice:{customer,livemode:false,status:'paid',currency:'usd',amount_paid:499},
  };
  const stripe = {subscriptions:{list:async input=>{
    assert.equal(input.customer,customer);
    return {data:[sub],has_more:false};
  }}};
  const bucket = { id:'creator-packs', public:false, file_size_limit:50_000_000, allowed_mime_types:['application/zip'] };
  const tables = {
    yamal_matches:history.reports.map(row=>({
      id:row.id, date:row.date, type:row.team==='Spain'?'International':'Club', opponent:row.opponent, minutes:null,
      goals:row.goals.filter(g=>g.role==='goal').length, assists:row.goals.filter(g=>g.role==='assist').length,
    })),
    creator_kits:[{user_id:userId,...structuredClone(kit)}],
    creator_billing:[{user_id:userId,livemode:false,customer_id:customer,revision:'one'}],
  };
  const db = {
    from(table) {
      let rows = tables[table];
      let fields;
      return {
        select(value){ fields=value.split(','); return this; },
        order(){ return this; },
        range(start,end){ rows=rows.slice(start,end+1); return this; },
        limit(n){ rows=rows.slice(0,n); return this; },
        eq(k,v){ rows=rows.filter(row=>row[k]===v); return this; },
        async abortSignal(){ return {data:rows.map(row=>Object.fromEntries(fields.map(k=>[k,row[k]])))}; },
      };
    },
    storage:{
      getBucket:async()=>({data:bucket}),
      from(name){
        assert.equal(name,'creator-packs');
        return {
          list:async (folder,{search})=>({data:objects.has(folder+'/'+search)?[{name:search}]:[]}),
          async upload(key,bytes,opts){
            assert.deepEqual(opts,{contentType:'application/zip',cacheControl:'0',upsert:false});
            assert.ok(!objects.has(key));
            objects.set(key,bytes);
            return {error:null};
          },
        };
      },
    },
  };
  const frames = [];
  function render(clip,{locale,skin}) {
    assert.equal(locale,kit.locale);
    assert.equal(skin.preview,false);
    assert.equal(skin.handle,kit.brand.handle);
    assert.equal(skin.logo.width,30);
    const canvas = createCanvas(360,640);
    raceCanvas(canvas,clip.film,locale,'Geist',skin)(clip.film.duration);
    frames.push(clip.slug);
    return canvas.toBuffer('image/png');
  }
  return { options:{db,stripe,config,render}, sub, tables, frames, objects, bucket };
}

test('private worker must be explicitly enabled with matching billing configuration',()=>{
  assert.ok(workerConfig(env));
  assert.equal(workerConfig({...env,STUDIO_CREATOR_PACKS_ENABLED:undefined}),null);
  assert.equal(workerConfig({...env,STUDIO_BILLING_ENABLED:'false'}),null);
  assert.equal(workerConfig({...env,VERCEL_ENV:'production'}),null);
  assert.equal(workerConfig({...env,GITHUB_ACTIONS:'true'}),null);
  assert.equal(workerConfig({...env,VERCEL:'1'}),null);
});

test('private pack has exactly three localized custom movies and captions; replays skip rendering',async()=>{
  const {options,objects,frames}=fixture();
  assert.deepEqual(await runCreatorPacks(options),published);
  assert.deepEqual([...objects.keys()],[path]);
  const files=unzipSync(objects.get(path));
  assert.deepEqual(Object.keys(files),['yamal-vs-messi-vs-ronaldo.mp4','yamal-vs-messi.mp4','yamal-vs-ronaldo.mp4','captions.txt']);
  const captions=strFromU8(files['captions.txt']);
  assert.equal(captions.split('Buts + passes décisives').length,4);
  assert.equal(captions.split('at='+history.reports.length).length,4);
  assert.doesNotMatch(captions,/test_creator|data:image|cus_test|Studio/);
  assert.equal((await runCreatorPacks(options)).skipped,1);
  assert.equal(frames.length,3);
});

test('an existing pack never suppresses the same design for a second paid creator',async()=>{
  const {options,objects,tables,frames,sub}=fixture();
  assert.deepEqual(await runCreatorPacks(options),published);
  const other='00000000-0000-4000-8000-000000000002';
  tables.creator_kits.push({user_id:other,...kit});
  tables.creator_billing.push({user_id:other,livemode:false,customer_id:'cus_other',revision:'two'});
  sub.customer='cus_other';
  sub.latest_invoice.customer='cus_other';
  options.stripe.subscriptions.list=async({customer})=>{
    assert.equal(customer,'cus_other');
    return {data:[sub],has_more:false};
  };
  assert.deepEqual(await runCreatorPacks(options),{...published,skipped:1});
  assert.deepEqual([...objects.keys()],[path,path.replace(userId,other)]);
  assert.equal(frames.length,6);
});

test('a missing, inactive or expired account, non-delivery slot or invalid kit never starts encoding',async()=>{
  for (const alter of [
    f=>f.tables.creator_billing.pop(),
    f=>f.tables.creator_billing[0].livemode=true,
    f=>f.sub.status='past_due',
    f=>f.sub.items.data[0].current_period_end=1,
    f=>f.tables.creator_kits[0].slot=2,
    f=>f.tables.creator_kits[0].brand.logo='https://example.org/bad',
  ]) {
    const f=fixture();
    alter(f);
    await runCreatorPacks(f.options);
    assert.equal(f.objects.size,0);
    assert.equal(f.frames.length,0);
  }
});

test('a changed kit, match, subscription or bucket during rendering prevents a stale upload',async()=>{
  for (const alter of [
    f=>f.tables.creator_kits[0].locale='es',
    f=>f.tables.creator_kits.pop(),
    f=>f.tables.yamal_matches.at(-1).goals++,
    f=>f.tables.creator_billing[0].revision='two',
    f=>f.sub.status='canceled',
    f=>f.bucket.public=true,
    ()=>{ throw Error('encoder failed'); },
  ]) {
    const f=fixture();
    let count=0;
    const summary=await runCreatorPacks({...f.options,render(){
      if (++count===3) alter(f);
      return Buffer.of(1);
    }});
    assert.equal(count,3);
    assert.equal(summary.published,0);
    assert.equal(f.objects.size,0);
  }
});

test('private encoder produces three ffprobe-verified silent MP4s with no provider calls', {
  skip:process.env.STUDIO_TEST_ENCODER!=='true',
},async()=>{
  const {options,objects}=fixture();
  loadFont();
  assert.deepEqual(await runCreatorPacks({...options,render:undefined}),published);
  const files=unzipSync(objects.get(path));
  const videos=Object.entries(files).filter(([name])=>name.endsWith('.mp4'));
  assert.equal(videos.length,3);
  for (const [,bytes] of videos) assert.equal(strFromU8(bytes.slice(4,8)),'ftyp');
});
