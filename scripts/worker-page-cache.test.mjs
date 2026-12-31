import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gzipSync, gunzipSync } from 'node:zlib';
import { fingerprint, rowFingerprint } from '../cloudflare/page-revisions.mjs';
import { handle } from '../cloudflare/public-cache.mjs';
import { homeRevision } from '../src/app/lib/homeRevision.ts';
import { verifySchedule } from '../cloudflare/home.mjs';
import { linkKey } from '../cloudflare/pages.mjs';
import { pitchPresets } from './pitch-pages.mjs';
import { yamalId } from '../src/app/lib/topRight.ts';

const row = { id: 158, goals: 1, tackles: 2 };
const detail = '/matches/158';
const translated = '/es/partidos/158';
const report = '/big-games';
const origin = 'https://www.yamalverse.com';

test('Top Right report and Studio share only exact, eligible cohorts in all five languages', async () => {
  const s = await setup();
  s.manifest.paths['/studio'] = 'archive';
  const snapshot = { cutoff: '2026-11-10', players: [{ id: yamalId, seconds: 1200 * 60 }] };
  const scopes = { all: snapshot, liga: snapshot };
  const jobs = pitchPresets({ snapshots: { 2025: scopes, 2026: scopes } }, s.manifest);
  assert.equal(jobs.length, 320);
  assert.equal(new Set(jobs.map(job => job.stem)).size, jobs.length);
  const opposite = new Map(jobs.map(job => [job.stem, job.link]));
  for (const job of jobs) {
    const res = await s.get(job.url);
    assert.equal(await res.text(), '<main>/_yv-pages' + job.stem + '.html.gz</main>', job.url);
    const linked = await s.get(job.link);
    assert.equal(linked.headers.get('x-yv-page'), 'prebuilt', job.link);
    const stem = (await linked.text()).match(/_yv-pages(.*)\.html\.gz/)?.[1];
    const back = opposite.get(stem);
    assert.ok(back, 'Missing counterpart: ' + job.link);
    assert.equal(await (await s.get(back)).text(), '<main>/_yv-pages' + job.stem + '.html.gz</main>', back);
  }
  const selection = 'season=2025&league=La+Liga&chart=radar&minutes=900';
  for (const path of ['/top-right-lamine?' + selection, '/studio?graphic=top-right&' + selection]) {
    assert.match(await (await s.get(path)).text(), /pitch-en-2025-liga-radar-900/);
    for (const extra of ['&pin=p_other', '&minutes=450', '&mode=per90&mode=per90', '&pair=shots', '&custom=1']) {
      assert.equal(await (await s.get(path + extra)).text(), 'Next');
    }
    assert.equal(await (await s.get(path, { headers: { cookie: 'session=1' } })).text(), 'Next');
  }
  const tracked = await s.get('/ca/top-right-lamine?' + selection.replace('+', '%20') + '&utm_source=statcard&utm_medium=share');
  assert.equal(tracked.headers.get('cache-control'), 'private, no-store');
  assert.match(await tracked.text(), /pitch-ca-2025-liga-radar-900/);
});

test('prepared pitch shares and free editor presets never become shared cache entries', async () => {
  const s = await setup();
  const report = '/top-right-lamine';
  const tracked = report + '?chart=radar&utm_source=statcard&utm_medium=share';
  const studio = '/studio?graphic=top-right&chart=radar';
  s.manifest.paths[report] = 'build';
  s.manifest.paths['/studio'] = 'archive';
  for (const path of [studio, tracked]) {
    s.manifest.variants[path] = '/studio/pitch-radar';
    const res = await s.get(path);
    assert.equal(res.headers.get('x-yv-page'), 'prebuilt');
    assert.equal(res.headers.get('cache-control'), 'private, no-store');
    for (const extra of ['&pin=p_other', '&season=2025', '&chart=scatter']) {
      assert.equal(await (await s.get(path + extra)).text(), 'Next');
    }
    assert.equal(await (await s.get(path, { headers: { cookie: 'session=1' } })).text(), 'Next');
  }
});

test('localized foul map shares keep the exact card selection or fall back to Next', async () => {
  const s = await setup();
  const route = '/es/faltas-recibidas';
  const query = route + '?view=map&card=red';
  const tracked = query + '&utm_source=statcard&utm_medium=share';
  s.manifest.paths[route] = 'archive';
  s.manifest.variants[query] = route + '/map-5';
  for (const path of [query, tracked]) {
    const res = await s.get(path);
    assert.equal(res.headers.get('x-yv-page'), 'prebuilt');
    assert.match(await res.text(), /faltas-recibidas\/map-5\.html\.gz/);
  }
  for (const path of [tracked + '&team=international', query + '&card=yellow',
    tracked + '&utm_medium=other', query + '&zone=right', query + '&code=private']) {
    assert.equal(await (await s.get(path)).text(), 'Next');
  }
  s.rows = [];
  s.now = 301;
  assert.equal(await (await s.get(tracked)).text(), 'Next');
});

test('only a base partnership share may serve the all-teammates document', async () => {
  const s = await setup();
  const path = '/fr/creation-occasions';
  const tracked = path + '?utm_source=statcard&utm_medium=share';
  s.manifest.chances = [path];
  s.manifest.paths[path] = 'archive';
  const result = await s.get(tracked);
  assert.equal(result.headers.get('x-yv-page'), 'prebuilt');
  assert.equal(result.headers.get('cache-control'), 'private, no-store');
  for (const extra of ['player=raphinha', 'team=club', 'utm_source=statcard', 'code=private']) {
    assert.equal(await (await s.get(tracked + '&' + extra)).text(), 'Next');
  }
});

async function setup() {
  const state = { now: 0, rows: [row], queries: [], assets: [], live: [], cache: new Map() };
  const pages = {
    now: () => state.now * 1000,
    manifest: {
      paths: { [detail]: '158', [translated]: '158', [report]: 'archive', '/passing': 'archive', '/movement': 'build' },
      variants: {
        '/big-games?view=ranked&top=15': '/big-games/variant-2',
        '/big-games?top=15&view=ranked': '/big-games/variant-2',
      },
      flight: { [detail]: { 'x-nextjs-prerender': '1', 'x-nextjs-stale-time': '300' } },
      revisions: { 158: await rowFingerprint(row), archive: await fingerprint(await Response.json([row]).arrayBuffer()) },
      headers: { 'X-Content-Type-Options': 'nosniff' },
    },
    settings: { NEXT_PUBLIC_SUPABASE_URL: 'https://public.invalid', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon' },
    request(url, options) {
      state.queries.push({ url, options });
      return state.originResponse?.(new URL(url), options) ?? Response.json(state.rows);
    },
  };
  const cache = {
    match(key) {
      const hit = state.cache.get(key.url);
      if (hit && state.now < hit.expires) {
        return new Response(hit.value, { headers: hit.until
          ? { 'x-yv-until': hit.until } : { 'x-yv-checked': hit.checked } });
      }
    },
    async put(key, res) {
      const ttl = Number(res.headers.get('cache-control').match(/\bmax-age=(\d+)/)?.[1]);
      const until = res.headers.get('x-yv-until');
      state.cache.set(key.url, { expires: state.now + ttl, value: await res.text(),
        ...(until ? { until } : { checked: res.headers.get('x-yv-checked') }) });
    },
    delete(key) { return state.cache.delete(key.url); },
  };
  const env = { ASSETS: { fetch(req) {
    const path = new URL(req.url).pathname;
    state.assets.push(path);
    return state.assetResponse?.() ?? new Response(req.method === 'HEAD' ? null : gzipSync('<main>' + path + '</main>'),
      { headers: { 'content-type': 'application/gzip' } });
  } } };
  const app = { fetch(req) {
    state.live.push(req);
    return new Response('Next', { status: state.liveStatus ?? 200, headers: { 'Cache-Control': 'private, no-store' } });
  } };
  state.manifest = pages.manifest;
  state.pages = pages;
  state.env = env;
  state.get = async (path, init, release = 'one') => {
    const tasks = [];
    const response = await handle(new Request(origin + path, init), env, { waitUntil: task => tasks.push(task) },
      app, {}, release, cache, pages);
    await Promise.all(tasks);
    return response;
  };
  return state;
}

test('Studio fast path serves only the fresh, anonymous free editor', async () => {
  const s = await setup();
  s.manifest.paths['/studio'] = 'archive';
  const page = await s.get('/studio');
  assert.equal(page.headers.get('x-yv-page'), 'prebuilt');
  assert.equal(await page.text(), '<main>/_yv-pages/studio.html.gz</main>');
  for (const headers of [{ authorization: 'Bearer fixture' }, { cookie: 'session=fixture' }, { rsc: '1' }]) {
    assert.equal(await (await s.get('/studio', { headers })).text(), 'Next');
  }
  for (const path of ['/studio?rival=messi', '/studio?code=example', '/api/studio/workspace']) {
    assert.equal(await (await s.get(path)).text(), 'Next');
  }
  for (const flag of ['STUDIO_BILLING_ENABLED', 'STUDIO_PACK_DOWNLOADS_ENABLED']) {
    s.env[flag] = 'true';
    assert.equal(await (await s.get('/studio')).text(), 'Next');
    delete s.env[flag];
  }
  s.now = 300;
  s.rows.push({ id: 159, goals: 0 });
  assert.equal(await (await s.get('/studio')).text(), 'Next');
  assert.equal(s.assets.length, 1);
  assert.equal(s.queries.length, 2);
});

test('shared links serve the same fresh selection to anonymous browsers and crawlers', async () => {
  const s = await setup();
  s.manifest.shared = {};
  s.manifest.selections = {};
  s.manifest.shells = { '/studio': 'studio', [report]: 'big-games', '/es/grandes-partidos': 'big-games' };
  Object.assign(s.manifest.paths, { '/studio': 'archive', '/es/grandes-partidos': 'archive' });
  const headers = { 'sec-fetch-dest': 'document', accept: 'text/html' };
  const project = '/studio?locale=fr&mode=games&stat=goals&team=club&at=100&rival=ronaldo';
  const search = '/big-games?q=England&view=ranked&top=20';
  const attribution = '&utm_source=statcard&utm_medium=share';
  for (const url of [project, search, '/es/grandes-partidos?q=Par%C3%ADs&team=club',
    '/big-games?season=2025%2F26&against=2024%2F25&sample=equal&round=quarter-finals-onward&page=2']) {
    const path = url.split('?')[0];
    s.manifest.selections[linkKey(new URL(url, origin))] = path + '/prepared';
    assert.equal((await s.get(url + attribution)).headers.get('x-yv-result'), 'prepared');
    for (const client of [headers, { 'user-agent': 'Twitterbot' }, {}, { 'sec-fetch-dest': 'empty' }]) {
      const res = await s.get(url, { headers: client });
      assert.equal(res.headers.get('x-yv-shell'), s.manifest.shells[path]);
      assert.equal(res.headers.get('x-yv-result'), 'prepared');
      assert.equal(res.headers.get('cache-control'), 'private, no-store');
      assert.equal(await res.text(), '<main>/_yv-pages' + path + '/prepared.html.gz</main>');
    }
    for (const extra of [{ cookie: 'member=1' }, { rsc: '1' }, { authorization: 'Bearer example' }]) {
      assert.equal(await (await s.get(url, { headers: { ...headers, ...extra } })).text(), 'Next');
    }
  }
  for (const url of [project + '&code=x', project + '&at=2', '/studio?at=0', '/studio?token=x',
    search + attribution + '&utm_source=statcard', search + '&utm_source=statcard', project + attribution + '&code=1',
    '/studio?mode=other', search + '&q=other', search + '&_rsc', '/big-games?top=11',
    '/big-games?q=' + 'a'.repeat(81), '/big-games?__yv_shell=1', '/passing?q=England']) {
    assert.equal(await (await s.get(url, { headers })).text(), 'Next');
  }
  for (const flag of ['STUDIO_BILLING_ENABLED', 'STUDIO_PACK_DOWNLOADS_ENABLED']) {
    s.env[flag] = 'true';
    assert.equal(await (await s.get(project, { headers })).text(), 'Next');
    delete s.env[flag];
  }
  assert.equal((await s.get(report + '?top=20&view=ranked&q=England', { headers })).headers.get('x-yv-shell'), 'big-games');
  assert.equal((await s.get(report + '?view=ranked&top=15', { headers })).headers.get('x-yv-shell'), null);
  s.now += 300;
  s.rows[0] = { ...row, goals: 2 };
  for (const url of [project, search]) assert.equal(await (await s.get(url, { headers })).text(), 'Next');
});

test('prepared Big Games links keep one archive deadline across query orders, crawlers and PNGs', async () => {
  const s = await setup();
  const key = 'q=England&top=20&view=ranked';
  const page = '/big-games?' + key;
  const image = '/big-games-preview?locale=en&' + key;
  s.manifest.shared = {};
  s.manifest.shells = { [report]: 'big-games' };
  s.manifest.selections = { [page]: '/big-games/england' };
  s.manifest.posters = { [image]: 'england.png' };
  for (const url of [page, '/big-games?q=England&view=ranked&top=20', '/big-games?view=ranked&top=20&q=England',
    '/big-games?top=20&view=ranked&q=%45ngland', page + '&%75tm_source=statcard&utm_medium=share']) {
    const response = await s.get(url);
    assert.equal(response.headers.get('x-yv-result'), 'prepared');
    assert.equal(s.assets.at(-1), '/_yv-pages/big-games/england.html.gz');
  }
  s.now = 299;
  s.assetResponse = () => new Response('image', { headers: { 'content-type': 'image/png' } });
  assert.equal((await s.get(image)).headers.get('x-yv-graphic'), 'prebuilt');
  assert.equal(s.queries.length, 1);
  for (const path of [page, image]) {
    for (const suffix of ['&q=England', '&%71=France', '&token=x', '&'.repeat(1025)]) {
      assert.equal(await (await s.get(path + suffix)).text(), 'Next');
    }
  }
  s.now = 300;
  s.rows = [];
  for (const path of [page, image]) assert.equal(await (await s.get(path)).text(), 'Next');
  assert.equal(s.assets.length, 6);
});

test('only validated, fresh teammate links and registered Big Games posters can use assets', async () => {
  const s = await setup();
  const pitch = '/teammates?view=pitch&partner=250465';
  const card = '/big-games-preview?locale=en&view=ranked&top=20&q=England';
  s.manifest.paths['/teammates'] = 'archive';
  s.manifest.teammates = ['/teammates'];
  s.manifest.teammatePages = { '/teammates?partner=250465&view=pitch': '/teammates/pedri' };
  s.manifest.posters = { '/big-games-preview?locale=en&q=England&top=20&view=ranked': 'verified.png' };
  assert.equal((await s.get(pitch)).headers.get('x-yv-page'), 'prebuilt');
  s.assetResponse = () => new Response('image', { headers: { 'content-type': 'image/png' } });
  assert.equal((await s.get(card)).headers.get('x-yv-graphic'), 'prebuilt');
  assert.deepEqual(s.assets, ['/_yv-pages/teammates/pedri.html.gz', '/_yv-pages/posters/verified.png']);
  for (const path of [pitch + '&partner=1', pitch + '&unknown=1', card + '&q=France', card + '&code=1']) {
    assert.equal(await (await s.get(path)).text(), 'Next');
  }
  for (const path of [pitch, card]) {
    assert.equal(await (await s.get(path, { headers: { cookie: 'session=one' } })).text(), 'Next');
  }
  s.rows = [];
  s.now = 300;
  for (const path of [pitch, card]) assert.equal(await (await s.get(path)).text(), 'Next');
  assert.equal(s.assets.length, 2);
});

test('no default partner substitution, including on stale, unregistered or signed-in share links', async () => {
  const s = await setup();
  const page = '/teammates?partner=250465&view=pitch';
  const image = '/teammates-preview?locale=en&partner=250465&view=pitch';
  s.manifest.paths['/teammates'] = 'archive';
  s.manifest.teammates = ['/teammates'];
  s.manifest.teammatePages = { [page]: '/teammates/pedri' };
  s.manifest.posters = { [image]: 'pedri.png' };
  const res = await s.get(page + '&utm_source=statcard&utm_medium=share');
  assert.equal(res.headers.get('x-yv-result'), 'prepared');
  assert.equal(res.headers.get('cache-control'), 'private, no-store');
  s.assetResponse = () => new Response('image', { headers: { 'content-type': 'image/png' } });
  assert.equal((await s.get(image)).headers.get('x-yv-graphic'), 'prebuilt');
  for (const path of [page, image]) {
    assert.equal(await (await s.get(path + '&team=club')).text(), 'Next');
    assert.equal(await (await s.get(path, { headers: { cookie: 'session=test' } })).text(), 'Next');
  }
  s.rows = [];
  s.now = 300;
  for (const path of [page, image]) assert.equal(await (await s.get(path)).text(), 'Next');
  assert.deepEqual(s.assets, ['/_yv-pages/teammates/pedri.html.gz', '/_yv-pages/posters/pedri.png']);
});

test('a registered club season and competition have their own share, never the broader partner sample', async () => {
  const s = await setup();
  const path = '/teammates?team=club&period=2024%2F25&competition=laliga&partner=250465';
  s.manifest.paths['/teammates'] = 'archive';
  s.manifest.teammates = ['/teammates'];
  s.manifest.teammatePages = { [linkKey(new URL(path, origin))]: '/teammates/pedri-laliga' };
  const response = await s.get(path + '&utm_source=statcard&utm_medium=share');
  assert.equal(response.headers.get('x-yv-result'), 'prepared');
  assert.deepEqual(s.assets, ['/_yv-pages/teammates/pedri-laliga.html.gz']);
  for (const invalid of [path.replace('laliga', 'ucl'), path + '&competition=laliga', path.replace('club', 'international')]) {
    assert.equal(await (await s.get(invalid)).text(), 'Next');
  }
});

test('localized match pages share only a five-minute digest per release', async () => {
  const s = await setup();
  const response = await s.get(detail);
  assert.equal(response.headers.get('x-yv-page'), 'prebuilt');
  assert.match(response.headers.get('content-type'), /^text\/html/);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.match(response.headers.get('cache-control'), /must-revalidate/);
  assert.equal(await response.text(), '<main>/_yv-pages/matches/158.html.gz</main>');
  assert.equal(s.queries[0].url.searchParams.get('id'), 'eq.158');
  assert.deepEqual([...s.cache.values()], [{ expires: 300, checked: '0', value: await rowFingerprint(row) }]);
  s.now = 299;
  const es = await s.get(translated);
  assert.equal(await es.text(), '<main>/_yv-pages/es/partidos/158.html.gz</main>');
  assert.equal(s.queries.length, 1);
  s.now = 300;
  assert.equal((await s.get(detail, { method: 'HEAD' })).body, null);
  assert.equal(s.queries.length, 2);
  await s.get(translated, {}, 'two');
  assert.equal(s.queries.length, 3);
  assert.equal(s.live.length, 0);
});

test('a goal or non-preview field correction invalidates every language, including after expiry', async () => {
  for (const edit of [{ goals: 2 }, { tackles: 3 }]) {
    const s = await setup();
    await s.get(detail);
    s.now = 301;
    s.rows = [{ ...row, ...edit }];
    for (const path of [translated, detail]) assert.equal(await (await s.get(path)).text(), 'Next');
    assert.equal(s.queries.length, 2);
    assert.equal(s.assets.length, 1);
    assert.equal(s.live.length, 2);
  }
});

test('new games invalidate all aggregate reports without invalidating unrelated build-only content', async () => {
  const s = await setup();
  assert.equal((await s.get(report)).headers.get('x-yv-page'), 'prebuilt');
  assert.equal(s.queries[0].url.searchParams.get('order'), 'id.desc');
  assert.equal(s.queries[0].url.searchParams.has('id'), false);
  s.rows = [{ ...row, id: 159 }, row];
  s.now = 300;
  for (const path of ['/passing', report]) assert.equal(await (await s.get(path)).text(), 'Next');
  assert.equal((await s.get('/movement')).headers.get('x-yv-page'), 'prebuilt');
  assert.equal(s.queries.length, 2);
  assert.equal(s.assets.length, 2);
});

test('a verified archive covers matches and reports only until its original deadline', async () => {
  const s = await setup();
  await s.get(report);
  s.now = 299;
  for (const path of [detail, translated, '/passing']) {
    assert.equal((await s.get(path)).headers.get('x-yv-page'), 'prebuilt');
  }
  assert.equal(s.queries.length, 1);
  assert.equal(s.cache.size, 1);
  s.rows = [{ ...row, tackles: 3 }];
  s.now = 300;
  assert.equal(await (await s.get(translated)).text(), 'Next');
  assert.equal(s.queries.length, 2);
});

test('a release boundary or an old edge hit cannot extend an archive check', async () => {
  const s = await setup();
  await s.get(report);
  s.now = 299;
  await s.get(report, {}, 'new');
  assert.equal(s.queries.length, 2);
  await s.get(report);
  assert.equal(s.queries.length, 2);
  s.rows = [];
  s.now = 300;
  assert.equal(await (await s.get(detail)).text(), 'Next');
  assert.equal(s.queries.length, 3);
});

test('a cross-isolate archive mismatch invalidates older rows but still permits unchanged matches', async () => {
  for (const changed of [true, false]) {
    const s = await setup();
    await s.get(detail);
    s.now = 1;
    const updated = changed ? { ...row, goals: 2 } : row;
    s.originResponse = url => Response.json(url.searchParams.has('id') ? [updated] : [{ ...row, id: 159 }, updated]);
    assert.equal(await (await s.get(report)).text(), 'Next');
    s.now = 2;
    s.pages.manifest = structuredClone(s.manifest);
    const response = await s.get(translated);
    if (changed) assert.equal(await response.text(), 'Next');
    else assert.equal(response.headers.get('x-yv-page'), 'prebuilt');
    assert.equal(s.queries.length, 3);
    assert.equal(s.queries.at(-1).url.searchParams.get('id'), 'eq.158');
  }
});

test('a cross-isolate archive check covers match navigation only until its original deadline', async () => {
  const s = await setup();
  await s.get(report);
  s.now = 299;
  s.pages.manifest = structuredClone(s.manifest);
  const response = await s.get(detail + '?_rsc=probe', { headers: { rsc: '1' } });
  assert.equal(response.headers.get('x-yv-navigation'), 'prebuilt');
  assert.equal(s.queries.length, 1);
  assert.equal(s.cache.size, 1);
  // Even if edge eviction lags, the recorded check time must win.
  s.cache.values().next().value.expires = 600;
  s.rows = [{ ...row, tackles: 3 }];
  s.now = 300;
  assert.equal(await (await s.get(translated)).text(), 'Next');
  assert.equal(s.queries.length, 2);
});

test('a cross-isolate archive check cannot cover a missing build digest', async () => {
  const s = await setup();
  await s.get(report);
  s.pages.manifest = structuredClone(s.manifest);
  delete s.pages.manifest.revisions[158];
  assert.equal(await (await s.get(detail)).text(), 'Next');
});

test('a cross-isolate archive check cannot mask a newer row mismatch', async () => {
  const s = await setup();
  await s.get(report);
  const [[key, proof]] = s.cache;
  s.cache.delete(key);
  s.now = 1;
  s.rows = [{ ...row, goals: 2 }];
  s.pages.manifest = structuredClone(s.manifest);
  assert.equal(await (await s.get(detail)).text(), 'Next');
  s.cache.set(key, proof);
  s.now = 2;
  s.pages.manifest = structuredClone(s.manifest);
  assert.equal(await (await s.get(translated)).text(), 'Next');
  assert.equal(s.queries.length, 2);
});

test('a changed archive bypasses stale individual digests even if their edge TTL is active', async () => {
  const s = await setup();
  await s.get(detail);
  s.now = 1;
  s.rows = [{ ...row, goals: 2 }];
  assert.equal(await (await s.get(report)).text(), 'Next');
  s.now = 2;
  assert.equal(await (await s.get(translated)).text(), 'Next');
  assert.equal(s.queries.length, 3);
  assert.equal(s.assets.length, 1);
});

test('overlapping cold reports and individual rows use the newer verified archive without restarting its clock', async () => {
  for (const path of [report, detail]) {
    const s = await setup();
    const start = Promise.withResolvers();
    const finish = Promise.withResolvers();
    s.originResponse = () => {
      start.resolve();
      return finish.promise;
    };
    const older = s.get(path);
    await start.promise;
    s.now = 2;
    s.originResponse = undefined;
    assert.equal((await s.get('/passing')).headers.get('x-yv-page'), 'prebuilt');
    s.now = 3;
    finish.resolve(Response.json([{ ...row, goals: 0 }]));
    assert.equal((await older).headers.get('x-yv-page'), 'prebuilt');
    s.now = 301;
    assert.equal((await s.get(translated)).headers.get('x-yv-page'), 'prebuilt');
    assert.equal(s.live.length, 0);
    assert.equal(s.queries.length, 2);
    s.rows = [];
    s.now = 302;
    assert.equal(await (await s.get(report)).text(), 'Next');
    assert.equal(s.queries.length, 3);
  }
});

test('late responses cannot reverse a newer archive mismatch', async () => {
  const s = await setup();
  const start = Promise.withResolvers();
  const finish = Promise.withResolvers();
  s.originResponse = () => {
    start.resolve();
    return finish.promise;
  };
  const late = s.get(report);
  await start.promise;
  s.now = 2;
  s.originResponse = undefined;
  s.rows = [];
  assert.equal(await (await s.get(report)).text(), 'Next');
  finish.resolve(Response.json([row]));
  assert.equal(await (await late).text(), 'Next');
  assert.equal(await (await s.get(translated)).text(), 'Next');
  assert.equal(s.assets.length, 0);
});

test('deleted or mismatched matches and untrusted verification responses only reach Next', async () => {
  for (const result of [
    () => Response.json([]), () => Response.json([row, row]), () => Response.json([{ ...row, id: 159 }]),
    () => new Response('{', { headers: { 'content-type': 'application/json' } }),
    () => new Response(JSON.stringify([row])), () => Response.json([row], { status: 503 }),
    () => Response.redirect('https://other.invalid/'), () => { throw Error('offline'); },
  ]) {
    const s = await setup();
    s.originResponse = result;
    assert.equal(await (await s.get(detail)).text(), 'Next');
    assert.equal(s.queries.length, 1);
    assert.equal(s.queries[0].options.redirect, 'manual');
    assert.equal(s.live.length, 1);
    assert.equal(s.assets.length, 0);
    assert.equal(s.cache.size, 0);
  }
});

test('only the two whitelisted query orders use filtered HTML, subject to archive freshness', async () => {
  const s = await setup();
  const ranked = '/big-games?top=15&view=ranked';
  for (const path of [ranked, '/big-games?view=ranked&top=15']) {
    assert.equal(await (await s.get(path)).text(), '<main>/_yv-pages/big-games/variant-2.html.gz</main>');
  }
  for (const suffix of ['&top=15', '&view=ranked', '&q=PSG', '&_rsc=7', '&page=2']) {
    assert.equal(await (await s.get(ranked + suffix)).text(), 'Next');
  }
  assert.equal(await (await s.get(ranked, { headers: { cookie: 'session=private' } })).text(), 'Next');
  s.rows = [];
  s.now = 300;
  assert.equal(await (await s.get(ranked)).text(), 'Next');
  assert.equal(s.assets.length, 2);
});

const flightHeaders = { rsc: '1', accept: 'text/x-component', 'next-url': '/matches',
  'next-router-state-tree': encodeURIComponent(JSON.stringify(['', { children: ['matches', {}] }])) };

test('real full-route Flight navigations get the matching private RSC payload, never HTML', async () => {
  const s = await setup();
  s.assetResponse = () => new Response(gzipSync('0:{"route":158}'), { headers: { 'content-type': 'application/gzip' } });
  for (const query of ['?_rsc=1qw_a-9', '?_rsc']) {
    const response = await s.get(detail + query, { headers: flightHeaders });
    assert.equal(response.headers.get('content-type'), 'text/x-component');
    assert.equal(response.headers.get('cache-control'), 'private, no-store');
    assert.equal(response.headers.get('x-nextjs-prerender'), '1');
    assert.equal(response.headers.get('x-nextjs-stale-time'), '300');
    assert.equal(response.headers.get('x-yv-navigation'), 'prebuilt');
    assert.match(response.headers.get('vary'), /Next-Router-Segment-Prefetch/);
    assert.equal(await response.text(), '0:{"route":158}');
  }
  assert.deepEqual(s.assets, ['/_yv-pages/matches/158.rsc.gz', '/_yv-pages/matches/158.rsc.gz']);
  s.now = 300;
  s.rows = [];
  assert.equal(await (await s.get(detail + '?_rsc=test', { headers: flightHeaders })).text(), 'Next');
});

test('segment, prefetch, private and ambiguous Flight requests bypass the public fast path', async () => {
  const s = await setup();
  const path = detail + '?_rsc=n8g';
  for (const name of ['next-router-segment-prefetch', 'next-router-prefetch', 'x-middleware-prefetch',
    'next-action', 'cookie', 'authorization', 'range']) {
    assert.equal(await (await s.get(path, { headers: { ...flightHeaders, [name]: '1' } })).text(), 'Next', name);
  }
  for (const url of [detail, path + '&team=club', path + '&_rsc=2', report + '?_rsc=test']) {
    assert.equal(await (await s.get(url, { headers: flightHeaders })).text(), 'Next', url);
  }
  assert.equal(await (await s.get(path)).text(), 'Next');
  assert.equal(s.queries.length + s.assets.length, 0);
});

test('unknown filters, private requests and non-document requests never query Supabase', async () => {
  const s = await setup();
  for (const name of ['cookie', 'authorization', 'range', 'rsc', 'next-router-prefetch', 'next-action',
    'next-router-state-tree', 'next-router-segment-prefetch', 'next-url', 'x-middleware-prefetch']) {
    assert.equal(await (await s.get(detail, { headers: { [name]: '1' } })).text(), 'Next');
  }
  await s.get(detail, { headers: { accept: 'text/x-component' } });
  await s.get(report, { method: 'POST' });
  for (const path of ['/matches/159', '/matches/0158', '/big-games?top=10', '/api/studio/workspace', '/studio']) {
    assert.equal(await (await s.get(path)).text(), 'Next');
  }
  assert.equal(s.queries.length, 0);
  assert.equal(s.assets.length, 0);
  assert.equal(s.cache.size, 0);
});

test('raw archive assets and cache entries cannot be requested directly', async () => {
  const s = await setup();
  for (const path of ['/_yv-pages/matches/158.html.gz', '/_yv-cache/one/revision/158']) {
    const res = await s.get(path);
    assert.equal(res.status, 404);
    assert.equal(res.headers.get('cache-control'), 'no-store');
  }
  assert.equal(s.live.length + s.assets.length + s.queries.length, 0);
});

const fixture = {
  id: '771', team: 'Barcelona', home: 'Barcelona', away: 'Espanyol',
  competition: 'La Liga', kickoff: '2027-02-02T20:00Z', timed: true,
};
const kickoff = Date.parse(fixture.kickoff) / 1000;
const insight = {
  generated_at: '2027-02-01T10:00Z', expires_at: '2027-02-02T12:01Z',
  headline: 'Derby preview', summary: 'Match preview', bullets: ['At home'], sources: [],
};

async function home({ news = null, now = kickoff - 8 * 3600 } = {}) {
  const s = await setup();
  s.now = now;
  s.news = news ? [news] : [];
  const latest = '2027-01-30';
  const day = { fixture, now: now * 1000, selection: 'unknown', partial: false };
  const localized = await homeRevision(day, latest);
  s.manifest.latest = latest;
  s.manifest.homes = { '/': await homeRevision(day, latest, news), '/es': localized, '/fr': localized };
  Object.assign(s.manifest.paths, { '/': 'archive', '/es': 'archive', '/fr': 'archive' });
  s.manifest.flight['/'] = s.manifest.flight[detail];
  const game = {
    id: '771', date: '2027-02-02T20:00Z', timeValid: true,
    status: { type: { name: 'STATUS_SCHEDULED' } },
    competitors: [
      { homeAway: 'home', team: { id: '83', displayName: 'Barcelona' } },
      { homeAway: 'away', team: { id: '88', displayName: 'Espanyol' } },
    ],
  };
  s.events = [{ id: '771', league: { slug: 'esp.1', name: 'Spanish LALIGA' }, competitions: [game] }];
  s.spain = { team: { id: '164' }, events: [] };
  s.originResponse = url => {
    if (url.pathname === '/rest/v1/yamal_matches') return Response.json(s.rows);
    if (url.pathname === '/rest/v1/ai_insights') return Response.json(s.news);
    if (url.host !== 'site.api.espn.com') throw Error('Unexpected home source');
    if (url.pathname.endsWith('/teams/83/schedule')) return Response.json({ team: { id: '83' }, events: s.events });
    if (url.pathname.endsWith('/teams/164/schedule')) return Response.json(s.spain);
    if (url.pathname.endsWith('/summary') && url.search === '?event=771') return Response.json(s.lineup ?? {});
    throw Error('Unexpected ESPN route');
  };
  return s;
}

const token = '67d8b63d-01c0-496f-8da8-50b3e51f0001';
const revisionPath = '/rest/v1/yamal_archive_revision';

test('only the staging home distinguishes cold archive validation from a repeat verdict', async () => {
  const header = 'x-yv-archive-check';
  for (const configured of [false, true]) {
    const s = await home();
    if (configured) {
      const origin = s.originResponse;
      s.manifest.archiveMarker = token;
      s.originResponse = url => url.pathname === revisionPath ? Response.json([{ revision: token }]) : origin(url);
    }
    assert.equal((await s.get('/')).headers.get(header), null);
    s.env.YV_ENVIRONMENT = 'staging';
    assert.equal((await s.get('/', {}, 'stage')).headers.get(header), configured ? 'marker' : 'full');
    assert.equal((await s.get('/', {}, 'stage')).headers.get(header), 'cache');
    assert.equal((await s.get(report, {}, 'stage')).headers.get(header), null);
  }
});

test('a verified marker covers cold home, all aggregate reports and match rows until the original deadline', async () => {
  const s = await home();
  const origin = s.originResponse;
  s.manifest.archiveMarker = token;
  let revision = token;
  s.originResponse = url => url.pathname === revisionPath ? Response.json([{ revision }]) : origin(url);
  assert.equal((await s.get('/')).headers.get('x-yv-page'), 'prebuilt');
  const [check] = s.queries.filter(q => q.url.pathname === revisionPath);
  assert.equal(check.url.search, '?select=revision');
  assert.equal(check.options.redirect, 'manual');
  assert.equal(check.options.cache, 'no-store');
  assert.equal(check.options.headers.apikey, 'anon');
  assert.ok(!s.queries.some(q => q.url.pathname === '/rest/v1/yamal_matches'));
  assert.equal(s.queries.length, 4);
  s.now += 299;
  assert.equal((await s.get(report)).headers.get('x-yv-page'), 'prebuilt');
  assert.equal((await s.get(detail)).headers.get('x-yv-page'), 'prebuilt');
  assert.equal(s.queries.length, 4);
  revision = token.slice(0, -1) + '2';
  s.rows = [{ ...row, tackles: 3 }];
  s.now++;
  assert.equal(await (await s.get('/')).text(), 'Next');
  assert.equal(await (await s.get(report)).text(), 'Next');
  assert.equal(s.queries.filter(q => q.url.pathname === '/rest/v1/yamal_matches').length, 1);
});

test('production D1 bypasses stale prebuilds on a changed marker without downloading the archive', async () => {
  const s = await home();
  s.env.YV_ENVIRONMENT = 'production';
  s.env.YV_PUBLIC_DB = {};
  s.manifest.archiveMarker = token;
  const origin = s.originResponse;
  let revision = token;
  s.originResponse = url => url.pathname === revisionPath ? Response.json([{ revision }]) : origin(url);
  assert.equal((await s.get('/')).headers.get('x-yv-page'), 'prebuilt');
  revision = token.slice(0, -1) + '2';
  s.now += 300;
  // Even a no-op update must bypass the prebuild. The Next reader verifies
  // the new revision; no archive hash is inferred from the marker alone.
  assert.equal(await (await s.get('/')).text(), 'Next');
  assert.equal(await (await s.get(report)).text(), 'Next');
  s.now += 300;
  assert.equal(await (await s.get(report)).text(), 'Next');
  assert.equal(s.queries.filter(q => q.url.pathname === revisionPath).length, 3);
  assert.ok(!s.queries.some(q => q.url.pathname === '/rest/v1/yamal_matches'));
  // Individual pages can still prove an unchanged row without a full scan.
  assert.equal((await s.get(detail)).headers.get('x-yv-page'), 'prebuilt');
  assert.equal(s.queries.at(-1).url.searchParams.get('id'), 'eq.158');
});

test('other deployments and unreadable production markers retain the full digest check', async () => {
  for (const [mode, binding, revision] of [
    ['staging', {}, token.slice(0, -1) + '2'],
    ['production', undefined, token.slice(0, -1) + '2'],
    ['production', {}, 'invalid'],
  ]) {
    const s = await setup();
    s.env.YV_ENVIRONMENT = mode;
    s.env.YV_PUBLIC_DB = binding;
    s.manifest.archiveMarker = token;
    s.originResponse = url => url.pathname === revisionPath ? Response.json([{ revision }]) : Response.json(s.rows);
    assert.equal((await s.get(report)).headers.get('x-yv-page'), 'prebuilt');
    assert.deepEqual(s.queries.map(q => q.url.pathname), [revisionPath, '/rest/v1/yamal_matches']);
  }
});

test('unreadable, ambiguous and rotated markers require the actual complete archive to match without D1', async () => {
  for (const reply of [
    () => new Response(null, { status: 404 }), () => new Response(null, { status: 403 }),
    () => Response.json([]), () => Response.json([{ revision: token }, { revision: token }]),
    () => Response.json([{ revision: 'not-a-revision' }]), () => Response.json([{ revision: token.slice(0, -1) + '2' }]),
    () => { throw new Error('timeout'); },
  ]) {
    const s = await setup();
    s.manifest.archiveMarker = token;
    s.originResponse = url => url.pathname === revisionPath ? reply() : Response.json(s.rows);
    assert.equal((await s.get(report)).headers.get('x-yv-page'), 'prebuilt');
    assert.deepEqual(s.queries.map(q => q.url.pathname), [revisionPath, '/rest/v1/yamal_matches']);
    s.now += 300;
    s.rows = [];
    assert.equal(await (await s.get(report)).text(), 'Next');
    assert.equal(s.queries.length, 4);
  }
});

test('schedule fingerprints preserve the original manifest format for both envelope shapes', async () => {
  const s = await home();
  const prefix = '{"timestamp":"2026-12-27T23:30:00Z",';
  const expected = {};
  const read = async url => {
    const data = await s.originResponse(new URL(url)).json();
    const id = data.team.id;
    const payload = JSON.stringify({ ...data, note: 'Fútbol' });
    const body = id === '83' ? payload.slice(1) : payload;
    const digest = await fingerprint(new TextEncoder().encode(body));
    expected['teams/' + id + '/schedule?fixture=true'] = id === '83' ? 'schedule:' + digest : digest;
    return new Response(id === '83' ? prefix + body : body, { headers: { 'content-type': 'application/json' } });
  };
  const { snapshot } = await verifySchedule(null, read, () => s.now * 1000);
  assert.deepEqual(snapshot.digests, expected);
});

test('a rotated ESPN envelope time can reuse a fixture, never a changed event or different schema', async () => {
  const s = await home();
  let timestamp = '2026-12-27T23:30:00Z';
  let nested = timestamp;
  const read = async url => {
    const data = await s.originResponse(new URL(url)).json();
    return Response.json({ timestamp, ...data, metadata: { timestamp: nested } });
  };
  const clock = () => s.now * 1000;
  const { snapshot } = await verifySchedule(null, read, clock);
  s.now += 301;
  timestamp = '2026-12-27T23:35:01Z';
  assert.equal((await verifySchedule(snapshot, read, clock)).snapshot, snapshot);
  nested = timestamp;
  assert.notEqual((await verifySchedule(snapshot, read, clock)).snapshot, snapshot);
  nested = '2026-12-27T23:30:00Z';
  timestamp = 'different format';
  assert.notEqual((await verifySchedule(snapshot, read, clock)).snapshot, snapshot);
  timestamp = '2026-12-27T23:35:01Z';
  s.events[0].competitions[0].date = '2027-02-04T20:00Z';
  const result = await verifySchedule(snapshot, read, clock);
  assert.notEqual(result.snapshot, snapshot);
  assert.equal(result.day.fixture.kickoff, '2027-02-04T20:00Z');
});

test('recheck both live feeds but reuse a post-build fixture only while their digests still agree', async () => {
  const s = await home();
  const calls = [];
  const read = url => { calls.push(url); return s.originResponse(new URL(url)); };
  const clock = () => s.now * 1000;
  const { snapshot } = await verifySchedule(null, read, clock);
  s.events[0].competitions[0].date = '2027-02-02T19:00Z';
  s.now += 300;
  const changed = await verifySchedule(snapshot, read, clock);
  assert.equal(changed.day.fixture.kickoff, '2027-02-02T19:00Z');
  s.now += 300;
  const verified = await verifySchedule(snapshot, read, clock);
  assert.equal(verified.snapshot, changed.snapshot);
  assert.equal(verified.day.now, clock());
  assert.equal(calls.length, 6);
  s.now = kickoff - 4 * 3600;
  await verifySchedule(snapshot, read, clock);
  assert.match(calls.at(-1), /summary[?]event=771$/);
  s.spain = null;
  assert.equal((await verifySchedule(snapshot, read, clock)).snapshot, null);
  s.spain = { team: { id: '164' }, events: [] };
  s.now = kickoff - 3600;
  assert.equal((await verifySchedule(snapshot, read, clock)).day.fixture, undefined);
  s.events[0].competitions[0].date = fixture.kickoff;
  assert.equal((await verifySchedule(snapshot, read, clock)).snapshot, snapshot);
});

test('a matching schedule reuses the fixture but always rechecks the lineup through kickoff', async () => {
  const s = await home();
  const calls = [];
  const read = url => { calls.push(url); return s.originResponse(new URL(url)); };
  const clock = () => s.now * 1000;
  const { snapshot } = await verifySchedule(null, read, clock);
  assert.deepEqual(snapshot.fixture, fixture);
  assert.equal((await verifySchedule(snapshot, read, clock)).snapshot, snapshot);
  assert.equal(calls.length, 4);
  s.now = kickoff - 4 * 3600;
  const first = await verifySchedule(snapshot, read, clock);
  assert.equal(first.snapshot, snapshot);
  assert.equal(first.day.selection, 'unknown');
  assert.match(calls.at(-1), /summary[?]event=771$/);
  s.lineup = {
    header: { id: '771', competitions: [{ id: '771', date: fixture.kickoff }] },
    rosters: [{ team: { id: '83' }, roster: Array.from({ length: 11 }, (_, i) =>
      ({ athlete: { id: i ? String(i) : '362150' }, starter: true })) }],
  };
  s.now += 300;
  const second = await verifySchedule(snapshot, read, clock);
  assert.equal(second.day.selection, 'starting');
  assert.equal(calls.filter(path => path.endsWith('summary?event=771')).length, 2);
  s.now = kickoff;
  assert.equal((await verifySchedule(snapshot, read, clock)).day.fixture, undefined);
  s.now = kickoff - 7 * 3600;
  s.manifest.schedule = snapshot;
  s.events[0].competitions[0].date = '2027-02-05T20:00Z';
  assert.equal(await (await s.get('/')).text(), 'Next');
  assert.equal(s.queries.length, 4);
  s.spain = null;
  assert.equal((await verifySchedule(snapshot, read, clock)).snapshot, null);
});

test('a fresh staging trial checks both schedules cold even with a recent build', async () => {
  const s = await home();
  s.env.YV_ENVIRONMENT = 'staging';
  s.manifest.schedule = (await verifySchedule(null, url => s.originResponse(new URL(url)), () => s.now * 1000)).snapshot;
  s.pages.requireLiveSchedule = true;
  const cold = await s.get('/');
  assert.equal(cold.headers.get('x-yv-page'), 'prebuilt');
  assert.equal(cold.headers.get('x-yv-schedule-check'), 'build-digest');
  assert.equal(s.queries.length, 4);
  assert.equal((await s.get('/')).headers.has('x-yv-schedule-check'), false);
  assert.equal(s.queries.length, 4);
  s.events = [];
  assert.equal(await (await s.get('/', {}, 'other')).text(), 'Next');
  assert.equal(s.queries.length, 8);
});

test('only staging discloses schedule parse vs reuse, without exposing the digest', async () => {
  for (const staging of [true, false]) {
    const s = await home();
    s.env.YV_ENVIRONMENT = staging ? 'staging' : 'production';
    s.pages.requireLiveSchedule = true;
    s.manifest.schedule = (await verifySchedule(null, url => s.originResponse(new URL(url)), () => s.now * 1000)).snapshot;
    s.events[0].extra = 'provider update';
    for (const mode of ['parse', 'isolate-digest']) {
      const response = await s.get('/');
      assert.equal(response.headers.get('x-yv-page'), 'prebuilt');
      assert.equal(response.headers.get('x-yv-schedule-check'), staging ? mode : null);
      s.now += 301;
    }
  }
});

test('a previously matching schedule cannot mask a published starting XI or a crossed kickoff', async () => {
  for (const crossKickoff of [false, true]) {
    const s = await home({ now: kickoff - 60 });
    s.manifest.schedule = (await verifySchedule(null, url => s.originResponse(new URL(url)), () => s.now * 1000)).snapshot;
    const origin = s.originResponse;
    s.originResponse = url => {
      if (url.pathname.endsWith('/summary')) {
        if (crossKickoff) s.now = kickoff;
        else s.lineup = {
          header: { id: '771', competitions: [{ id: '771', date: fixture.kickoff }] },
          rosters: [{ team: { id: '83' }, roster: Array.from({ length: 11 }, (_, i) =>
            ({ athlete: { id: i ? String(i) : '362150' }, starter: true })) }],
        };
      }
      return origin(url);
    };
    assert.equal(await (await s.get('/')).text(), 'Next');
    assert.equal(s.queries.length, 5);
  }
});

test('build-time fixture reuse never extends the original five-minute deadline', async () => {
  const s = await home();
  s.manifest.schedule = (await verifySchedule(null, url => s.originResponse(new URL(url)), () => s.now * 1000)).snapshot;
  s.events = [];
  s.now += 299;
  assert.equal((await s.get('/')).headers.get('x-yv-page'), 'prebuilt');
  assert.equal(s.queries.length, 2);
  s.now++;
  assert.equal(await (await s.get('/')).text(), 'Next');
  assert.equal(s.queries.filter(({ url }) => new URL(url).host === 'site.api.espn.com').length, 2);
});

test('active English insight expires on the dot, independently of the shared localized schedule', async () => {
  const s = await home({ news: insight });
  assert.equal(await (await s.get('/')).text(), '<main>/_yv-pages/index.html.gz</main>');
  assert.equal(await (await s.get('/es')).text(), '<main>/_yv-pages/es.html.gz</main>');
  const ai = s.queries.find(({ url }) => url.pathname === '/rest/v1/ai_insights');
  assert.equal(ai.url.searchParams.get('status'), 'eq.success');
  assert.equal(ai.url.searchParams.get('surface'), 'eq.home');
  assert.equal(ai.url.searchParams.get('order'), 'generated_at.desc');
  assert.equal(ai.options.headers.apikey, 'anon');
  s.now += 59;
  assert.equal((await s.get('/?_rsc=nav', { headers: flightHeaders })).headers.get('x-yv-navigation'), 'prebuilt');
  assert.equal(s.queries.length, 6);
  s.now++;
  assert.equal(await (await s.get('/?_rsc=nav', { headers: flightHeaders })).text(), 'Next');
  assert.equal(await (await s.get('/')).text(), 'Next');
  assert.equal(await (await s.get('/fr')).text(), '<main>/_yv-pages/fr.html.gz</main>');
  assert.equal(s.queries.length, 9);
});

test('a changed or partially unavailable ESPN schedule invalidates the homepage despite an unchanged archive', async () => {
  for (const change of [s => { s.events = []; }, s => { s.spain = null; }]) {
    const s = await home();
    assert.equal((await s.get('/es')).headers.get('x-yv-page'), 'prebuilt');
    change(s);
    s.now += 299;
    assert.equal((await s.get('/fr')).headers.get('x-yv-page'), 'prebuilt');
    s.now++;
    assert.equal(await (await s.get('/es')).text(), 'Next');
    assert.equal(await (await s.get('/fr')).text(), 'Next');
    assert.equal((await s.get(report)).headers.get('x-yv-page'), 'prebuilt');
    assert.equal(s.queries.length, 6);
  }
});

test('kickoff and the lineup window shorten the five-minute homepage lifetime', async () => {
  for (const boundary of [kickoff, kickoff - 4 * 3600]) {
    const s = await home({ now: boundary - 60 });
    assert.equal((await s.get('/')).headers.get('x-yv-page'), 'prebuilt');
    s.lineup = {
      header: { id: '771', competitions: [{ id: '771', date: fixture.kickoff }] },
      rosters: [{ team: { id: '83' }, roster: Array.from({ length: 11 }, (_, i) =>
        ({ athlete: { id: i ? String(i) : '362150' }, starter: true })) }],
    };
    s.now = boundary - 1;
    assert.equal((await s.get('/')).headers.get('x-yv-page'), 'prebuilt');
    s.now = boundary === kickoff ? kickoff : boundary + 1;
    assert.equal(await (await s.get('/')).text(), 'Next');
  }
});

test('only successful publication purges active insight and localized schedule checks before their deadline', async () => {
  const s = await home({ news: insight });
  for (const path of ['/', '/es']) assert.equal((await s.get(path)).headers.get('x-yv-page'), 'prebuilt');
  s.news = [{ ...insight, summary: 'Updated preview' }];
  const revalidate = '/api/cron/revalidate?target=home-insight&phase=';
  await s.get(revalidate + 'check', { method: 'POST' });
  s.liveStatus = 401;
  assert.equal((await s.get(revalidate + 'publish', { method: 'POST' })).status, 401);
  assert.equal((await s.get('/')).headers.get('x-yv-page'), 'prebuilt');
  s.liveStatus = 200;
  assert.equal((await s.get(revalidate + 'publish', { method: 'POST' })).status, 200);
  assert.equal(await (await s.get('/')).text(), 'Next');
  assert.equal((await s.get('/fr')).headers.get('x-yv-page'), 'prebuilt');
  assert.equal(s.queries.length, 11);
});

test('gzip passes through only if accepted, otherwise the HTML is decoded exactly once', async () => {
  const s = await setup();
  for (const [encoding, gzip] of [['br, gzip', true], ['gzip;q=0.75', true], ['gzip;q=0', false], ['identity', false]]) {
    const res = await s.get(detail, { headers: { 'accept-encoding': encoding } });
    assert.match(res.headers.get('vary'), /Accept-Encoding/i);
    assert.equal(res.headers.get('content-encoding'), gzip ? 'gzip' : null);
    const html = gzip ? gunzipSync(await res.arrayBuffer()).toString() : await res.text();
    assert.equal(html, '<main>/_yv-pages/matches/158.html.gz</main>');
  }
  assert.equal(s.queries.length, 1);
});

test('missing, redirected and incorrectly typed assets fall back to Next', async () => {
  const s = await setup();
  for (const result of [
    () => new Response(null, { status: 404 }), () => Response.redirect('https://other.invalid/'),
    () => new Response('<html>wrong page</html>', { headers: { 'content-type': 'text/html' } }),
  ]) {
    s.assetResponse = result;
    const response = await s.get(detail);
    assert.equal(response.headers.has('x-yv-page'), false);
    assert.equal(await response.text(), 'Next');
  }
  assert.equal(s.queries.length, 1);
  assert.equal(s.assets.length, 3);
});
