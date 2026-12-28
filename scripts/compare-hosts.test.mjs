import test from 'node:test';
import assert from 'node:assert/strict';
import { afterExpiry, compareHosts, deployedOrigin, frankfurtVerified, homePairVerified, pitchChecksVerified,
  probeDynamic, profileCustom, profileHome, refreshProbe, rehearseHosts } from './compare-hosts.mjs';
import { customProbesValid, joinInvocations } from './staging-metrics.mjs';

const prod = 'https://www.yamalverse.com';
const stage = 'https://yamalverse-staging.demo-account.workers.dev';
const local = 'http://127.0.0.1:8788';
const key = 'synthetic-credential';
test('custom staging ignores empty chart shells and never follows an untrusted image link', async () => {
  const paths = [];
  const options = { key: 'a'.repeat(64), request: async (url, init) => {
    paths.push(url);
    assert.equal(init.redirect, 'manual');
    assert.equal(init.credentials, 'omit');
    return new Response('<main></main><meta property="og:image" content="https://example.com/other.png">', {
      headers: { 'content-type': 'text/html', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' },
    });
  } };
  await assert.rejects(profileCustom(prod, options), /Invalid rehearsal origin/);
  await assert.rejects(profileCustom(stage, { ...options, key: '' }), /Invalid staging credential/);
  const report = await profileCustom(stage, options);
  assert.equal(paths.length, 8);
  assert.ok(paths.every(path => path.startsWith(stage + '/')));
  assert.ok(report.dynamic.every(row => !row.ok && row.status === 200));
});
const routes = ['/matches/158', '/big-games', '/matches', '/movement', '/passing', '/es/partidos/158'];
const chart = '/movement/chart?locale=en&v=0123456789abcdef';
const card = '/card-archive/158/0123456789abcdef/en-preview.png';
const search = '/big-games?view=ranked&top=20&q=England';
const project = '/studio?rival=ronaldo&mode=games&stat=goals&at=100';
const workspace = '/api/studio/workspace';
const browserSearch = '/big-games?q=England&view=ranked&top=20';
const browserProject = '/studio?at=100&mode=games&stat=goals&rival=ronaldo';
const madrid = '/big-games?team=club&view=ranked&period=season%3A2024%2F25&q=Real+Madrid';
const browserMadrid = '/big-games?q=Real+Madrid&period=season%3A2024%2F25&team=club&view=ranked';
const graphic = '/big-games-preview?locale=en&q=England&top=20&view=ranked';
const madridGraphic = '/big-games-preview?locale=en&team=club&period=season%3A2024%2F25&q=Real+Madrid&view=ranked';
const pedriGraphic = '/teammates-preview?locale=en&view=pitch&partner=250465';
const ligaQuery = 'team=club&period=2024%2F25&competition=laliga&partner=250465';
const liga = '/teammates?' + ligaQuery;
const ligaGraphic = '/teammates-preview?locale=en&' + ligaQuery;
const graphics = [graphic, madridGraphic, pedriGraphic, ligaGraphic];
const pitch = '/teammates?view=pitch&partner=250465&utm_source=statcard&utm_medium=share';
const pitchHtml = '<meta property="og:url" content="' + prod + '/teammates?view=pitch&amp;partner=250465">' +
  '<meta property="og:image" content="' + prod + pedriGraphic + '">' +
  '<meta name="twitter:image" content="' + prod + pedriGraphic + '">' +
  '<main><button aria-pressed="true">On the pitch</button><div data-yv-teammate="view=pitch&amp;partner=250465">' +
  '<h2>Yamal <span>×</span> Pedri</h2></div></main>';
const ligaHtml = '<meta property="og:url" content="' + prod + liga + '">' +
  '<meta property="og:image" content="' + prod + ligaGraphic + '">' +
  '<meta name="twitter:image" content="' + prod + ligaGraphic + '">' +
  '<main><button aria-pressed="true">Starts</button><div data-yv-teammate="' + ligaQuery.replaceAll('&', '&amp;') + '">' +
  '<h2>Yamal <span>×</span> Pedri</h2><p>2024/25 · La Liga</p>' +
  '<table><tr><td>28</td><th>Starts</th><td>3</td></tr></table></div></main>';
const probes = ['/studio', '/big-games?view=ranked&top=15', '/movement/chart?locale=en',
  '/cards/match/158/en-preview.png', browserSearch, browserProject, browserMadrid,
  search, project, madrid, liga, ...graphics, '/teammates', pitch, workspace, chart, card, '/matches/158?_rsc',
  '/top-right-lamine', '/studio?graphic=top-right', '/studio?graphic=top-right&chart=radar'];

function probeFixture(path) {
  const headers = new Headers({ 'x-robots-tag': 'noindex', 'cache-control': 'private, no-store' });
  if (path === workspace) return new Response(null, { status: 404, headers });
  if (path.endsWith('?_rsc')) {
    headers.set('x-yv-navigation', 'prebuilt');
    headers.set('content-type', 'text/x-component');
    return new Response('0:[]', { headers });
  }
  if (path.startsWith('/movement/') || path.endsWith('.png') || graphics.includes(path)) {
    if (path !== card) headers.set('x-yv-graphic', 'prebuilt');
    if (path === '/movement/chart?locale=en') {
      headers.set('location', chart);
      return new Response(null, { status: 307, headers });
    }
    const png = Buffer.alloc(24);
    png.writeUInt32BE(0x89504e47);
    png.writeUInt32BE(1200, 16);
    png.writeUInt32BE(630, 20);
    headers.set('content-type', 'image/png');
    return new Response(png, { headers });
  }
  headers.set('content-type', 'text/html');
  headers.set('x-yv-page', 'prebuilt');
  if (path === pitch || path === liga) headers.set('x-yv-result', 'prepared');
  if ([browserProject, project, browserSearch, search, browserMadrid, madrid].includes(path)) {
    const kind = [browserProject, project].includes(path) ? 'studio' : 'big-games';
    const england = [browserSearch, search].includes(path);
    headers.set('x-yv-shell', kind);
    headers.set('x-yv-result', kind === 'studio' ? 'indexed' : 'prepared');
    const image = kind === 'studio' ? '/og-image.jpeg' : england ? graphic : madridGraphic;
    const text = kind === 'studio' ? '<p lang="en">First 100 games · Club &amp; country · Goals · Yamal 21 / Ronaldo 17' :
      (england ? '<p>All competitions · vs England · Top 20 opponents' :
        '<p>Barcelona · 2024/25 · vs Real Madrid · Top 10 opponents') + ' · Games: 5 · Goals: 2 · Assists: 3';
    return new Response('<meta property="og:image" content="' + prod + image.replaceAll('&', '&amp;') +
      '"><main ' + (kind === 'studio' ? 'data-yv-studio="public" ' : '') +
      'data-yv-shell="' + kind + '"><noscript><section data-yv-result="' + kind + '">' +
      text + '</p></section></noscript></main>', { headers });
  }
  const html = {
    '/teammates': '<main>Cubarsí · Pedri</main><link rel="canonical" href="' + prod + '/teammates">',
    '/': '<main data-yv-home="' + 'a'.repeat(64) + '">Home</main>',
    '/studio': '<main data-yv-studio="public"><section id="race-preview"></section></main>',
    '/top-right-lamine': '<main data-yv-pitch="scatter:2026:2026-12-27"></main>',
    '/studio?graphic=top-right': '<main data-yv-studio="public" data-yv-pitch="scatter:2026:2026-12-27"></main>',
    '/studio?graphic=top-right&chart=radar': '<main data-yv-studio="public" data-yv-pitch="radar:2026:2026-12-27"></main>',
    [pitch]: pitchHtml,
    [liga]: ligaHtml,
  };
  return new Response(html[path] ?? '<main>stats</main>', { headers });
}

test('dynamic samples keep only well formed Cloudflare placement values', async () => {
  for (const value of ['local-EWR', 'remote-SJC', null, 'remote-xyz', 'local-SJCI', 'unknown-LAX', key]) {
    const request = async () => {
      const response = probeFixture('/');
      if (value) response.headers.set('cf-placement', value);
      return response;
    };
    const results = await probeDynamic(stage, { request, key, run: 'placement', cold: true });
    for (const sample of results) {
      if (['local-EWR', 'remote-SJC'].includes(value)) assert.equal(sample.placement, value);
      else assert.ok(!('placement' in sample));
    }
  }
});

test('only known staging schedule diagnostics enter the timing report', async () => {
  for (const mode of ['build-digest', 'isolate-digest', 'parse', 'unknown', key]) {
    const request = async () => new Response(null, { status: 204, headers: {
      'cf-ray': '88aabbccddeeff11-EWR', 'cache-control': 'no-store', 'x-robots-tag': 'noindex',
      'x-yv-schedule-check': mode,
    } });
    const sample = await refreshProbe(stage, { key, request });
    assert.equal(sample.scheduleCheck, mode === key || mode === 'unknown' ? undefined : mode);
  }
});

test('Frankfurt verification includes every paired document, refresh, custom and profile request', async () => {
  const headers = { 'cf-ray': '88aabbccddeeff11-EWR', 'cf-placement': 'remote-FRA',
    'cache-control': 'no-store', 'x-robots-tag': 'noindex' };
  const options = { key: 'a'.repeat(64), request: async () => new Response(null, { status: 204, headers }) };
  const refresh = await refreshProbe(stage, options);
  const profile = await profileHome(stage, options);
  const custom = await profileCustom(stage, options);
  assert.equal(refresh.ray.colo, 'EWR');
  assert.equal(refresh.placement, 'remote-FRA');
  assert.equal(frankfurtVerified(profile), true);
  assert.equal(frankfurtVerified(custom), true);
  const report = await compareHosts(stage, { key, request: async url => {
    const { origin, pathname } = new URL(url);
    const f = fixture(pathname, origin === stage);
    f.headers.set('cf-placement', origin === stage ? 'remote-FRA' : 'local-EWR');
    return new Response(f.html, { headers: f.headers });
  } });
  report.dynamic = [refresh];
  assert.equal(frankfurtVerified(report), true);
  for (const placement of ['remote-SJC', 'local-FRA', undefined]) {
    refresh.placement = placement;
    assert.equal(frankfurtVerified(report), false);
  }
  refresh.placement = 'remote-FRA';
  report.results.at(-1).placements.pop();
  assert.equal(frankfurtVerified(report), false);
  assert.equal(frankfurtVerified({ results: [], dynamic: [] }), false);
});

test('first and expired home pairs require the selected proof source and a repeat archive hit', () => {
  for (const marker of ['revision', null]) {
    const first = { path: '/', ok: true, round: 'first', revision: marker ? 'marker' : 'full', home: 'live' };
    const repeat = { path: '/', ok: true, round: 'repeat', revision: 'cache', home: 'cache' };
    const pair = [first, repeat];
    assert.equal(homePairVerified(pair, { marker, background: false }), true);
    assert.equal(homePairVerified(pair, { marker, background: true }), false);
    assert.equal(homePairVerified([{ ...first, home: 'cache' }, repeat], { marker }), false);
    assert.equal(homePairVerified([first, { ...repeat, home: 'live' }], { marker }), false);
    assert.equal(homePairVerified([{ ...first, revision: 'cache' }, repeat], { marker }), false);
    assert.equal(homePairVerified([first, { ...repeat, revision: first.revision }], { marker }), false);
    assert.equal(homePairVerified([first], { marker }), false);
    const refreshed = pair.map(row => ({ ...row, home: 'background' }));
    assert.equal(homePairVerified(refreshed, { marker, background: true }), true);
    assert.equal(homePairVerified(refreshed, { marker, background: false }), false);
  }
});

test('standard and post-expiry Top Right probes require a live proof then shared cache hits', async () => {
  const request = async url => {
    const path = url.slice(stage.length);
    const response = probeFixture(path);
    response.headers.set('x-yv-pitch-check', path === '/studio' ? key : 'cache');
    return response;
  };
  const dynamic = await probeDynamic(stage, { key, request, run: 'revision' });
  assert.equal(JSON.stringify(dynamic).includes(key), false);
  const standard = { dynamic };
  const custom = customProfile().report;
  for (const report of [standard, custom]) {
    const presets = report.dynamic.filter(row => row.prebuilt && row.path.startsWith('/top-right-lamine'));
    if (report.custom) report.dynamic.forEach(row => { if (row.prebuilt) row.pitchCheck = 'cache'; });
    assert.equal(pitchChecksVerified(report), false);
    assert.equal(pitchChecksVerified(report, false), true);
    presets[0].pitchCheck = 'live';
    assert.equal(pitchChecksVerified(report), true);
    presets[1].pitchCheck = 'live';
    assert.equal(pitchChecksVerified(report), false);
    delete presets[1].pitchCheck;
    assert.equal(pitchChecksVerified(report, false), false);
  }
});

test('after expiry sample home, browser, crawler and exact image twice on staging only', async () => {
  const calls = [];
  const report = await afterExpiry(stage, { key, request: async url => {
    calls.push(url);
    return probeFixture(url.slice(stage.length));
  } });
  assert.equal(report.expired, true);
  assert.deepEqual(report.results, []);
  assert.deepEqual(calls, ['/', browserSearch, search, graphic].flatMap(path => [stage + path, stage + path]));
  assert.ok(report.dynamic.every(s => s.ok));
  assert.equal(JSON.stringify(report).includes(key), false);
  await assert.rejects(afterExpiry(prod, { key }), /origin/);
});

test('only homepage probes record allowlisted archive check markers', async () => {
  for (const value of ['marker', 'cache', 'full', null, key]) {
    const request = async url => {
      const response = probeFixture(url.slice(stage.length));
      if (value) response.headers.set('x-yv-archive-check', value);
      return response;
    };
    const home = await probeDynamic(stage, { request, key, run: 'revision', cold: true });
    for (const sample of home) {
      assert.equal(sample.revision, value && value !== key ? value : undefined);
    }
    const others = await probeDynamic(stage, { request, key, run: 'revision' });
    assert.ok(others.every(sample => !('revision' in sample)));
  }
});

test('collects staging errors by Ray without counting failed requests as fast samples', async () => {
  let calls = 0;
  const report = await compareHosts(stage, { key, collectFailures: true, request: async url => {
    const cf = url.startsWith(stage);
    const { headers, html } = fixture(new URL(url).pathname, cf);
    if (cf && calls++ === 0) return new Response(key, { status: 503, headers });
    if (cf && calls === 36) return new Response(key, { status: 401, headers });
    return new Response(html, { headers });
  } });
  assert.equal(calls, 36);
  assert.deepEqual(report.results[0].failed, [{ round: 0, status: 503 }]);
  assert.deepEqual(report.results.at(-1).failed, [{ round: 5, status: 401 }]);
  assert.equal(report.results[0].cloudflare, null);
  assert.equal(JSON.stringify(report).includes(key), false);
});

test('count only unique invocation metrics for the staging Worker, never request headers', () => {
  const report = {
    results: [{ path: '/matches', rays: ['1', '2', '3', '4', '5', '6'].map(id => ({ id })) }],
    dynamic: [{ path: '/', round: 'first', ray: { id: '7' }, scheduleCheck: 'parse' },
      { path: '/', round: 'repeat', ray: { id: '8' }, scheduleCheck: key }],
  };
  const event = (rayId, changes) => ({ $metadata: { rayId }, $workers: {
    eventType: 'fetch', scriptName: 'yamalverse-staging', cpuTimeMs: 0, wallTimeMs: 100, outcome: 'ok',
    event: { request: { headers: { authorization: key } } }, ...changes,
  } });
  const metrics = joinInvocations(report, [
    event('1-SJC'), event('2', { cpuTimeMs: 11 }), event('3', { outcome: 'exceededCpu' }),
    event('4', { scriptName: 'production' }), event('5'), event('5'), event('6', { cpuTimeMs: null }),
    event('7', { cpuTimeMs: 10 }), event('8', { cpuTimeMs: 4 }), event('unrelated'),
  ]);
  assert.equal(metrics.rows[0].cpuMs, 0);
  assert.equal(metrics.rows.at(-1).cpuMs, 4);
  assert.equal(metrics.rows.at(-2).scheduleCheck, 'parse');
  assert.ok(!('scheduleCheck' in metrics.rows.at(-1)));
  assert.equal(metrics.failures, 2);
  assert.equal(metrics.atBudget, 1);
  assert.equal(metrics.outsideTarget, 2);
  const margin = joinInvocations(report, [event('7', { cpuTimeMs: 7 }), event('8', { cpuTimeMs: 6 })]);
  assert.equal(margin.outsideTarget, 1);
  assert.equal(margin.failures, 0);
  assert.equal(margin.atBudget, 0);
  assert.equal(metrics.missing, 3);
  assert.equal(JSON.stringify(metrics).includes(key), false);
  const requestRay = value => ({ event: { request: { headers: { 'cf-ray': value, authorization: key } } } });
  const fallback = joinInvocations(report, [
    event(undefined, requestRay('1-FRA')), event('2', requestRay('2-SJC')),
    event('3', requestRay('4')), event(undefined, requestRay('5-malformed')),
    event('6', requestRay('6')), event(undefined, requestRay('6')),
  ]);
  assert.equal(fallback.missing, 6);
  assert.deepEqual(fallback.rows.filter(r => r.cpuMs === 0).map(r => r.round), [0, 1]);
  assert.equal(JSON.stringify(fallback).includes(key), false);
});

function customProfile() {
  const filters = 'season=2025&league=La+Liga&chart=radar&minutes=900';
  const path = '/top-right-lamine?' + filters;
  const control = path + '&pair=progression';
  const map = '/shooting/shot-map?part=left&goals=1';
  const poster = '/shooting/shot-map/chart?part=left&goals=1&locale=en&v=0123456789abcdef';
  const paths = [path, '/studio?graphic=top-right&' + filters, map, control, poster];
  const dynamic = paths.flatMap((path, index) => ['first', 'repeat'].map((round, i) => ({
    path, round, ok: true, status: 200, ray: { id: String(index * 2 + i) }, prebuilt: path !== control,
  })));
  const events = dynamic.map(({ ray, prebuilt }) => ({ $metadata: { rayId: ray.id }, $workers: {
    eventType: 'fetch', scriptName: 'yamalverse-staging', cpuTimeMs: prebuilt ? 6 : 319,
    wallTimeMs: 4000, outcome: 'ok',
  } }));
  return { report: { custom: true, dynamic, results: [] }, events };
}

test('paid refresh budget requires a measured live check, not just the homepage path', () => {
  const homepage = { path: '/', ok: true, status: 200, prebuilt: true, home: 'live', scheduleCheck: 'parse' };
  const timer = { path: '/_yv-profile/refresh', ok: true, status: 204, scheduleCheck: 'build-digest' };
  function measure(probe, cpuTimeMs, paid = true) {
    return joinInvocations({ results: [], dynamic: [{ ...probe, ray: { id: '7' } }] }, [{
      $metadata: { rayId: '7' }, $workers: {
        eventType: 'fetch', scriptName: 'yamalverse-staging', cpuTimeMs, wallTimeMs: 200, outcome: 'ok',
      },
    }], { paid });
  }
  for (const probe of [homepage, timer]) {
    assert.equal(measure(probe, 24).outsideTarget, 0);
    assert.equal(measure(probe, 25).outsideTarget, 1);
    assert.equal(measure(probe, 26).failures, 1);
    assert.equal(measure(probe, 7, false).outsideTarget, 1);
    assert.equal(measure({ ...probe, scheduleCheck: undefined }, 14).failures, 1);
  }
  for (const change of [{ home: 'cache' }, { home: 'background' }, { path: '/other' },
    { ok: false }, { status: 500 }, { prebuilt: false }, { scheduleCheck: 'other' }]) {
    const probe = { ...homepage, ...change };
    assert.equal(measure(probe, 9).outsideTarget, 0);
    assert.equal(measure(probe, 10).outsideTarget, 1);
    assert.equal(measure(probe, 14).failures, 1);
  }
});

test('paid render budget applies only to the verified dynamic pair and never hides a missing invocation', () => {
  const { report, events } = customProfile();
  const score = () => joinInvocations(report, events, { paid: true });
  assert.ok(customProbesValid(report));
  assert.equal(joinInvocations(report, events).failures, 2);
  assert.equal(joinInvocations(report, events, { paid: 'false' }).failures, 2);
  assert.equal(score().outsideTarget, 0);
  assert.equal(score().failures, 0);
  events[0].$workers.cpuTimeMs = 9;
  events[6].$workers.cpuTimeMs = 1000;
  assert.equal(score().outsideTarget, 1);
  assert.equal(score().failures, 0);
  events[0].$workers.cpuTimeMs = 10;
  assert.equal(score().outsideTarget, 2);
  events[6].$workers.cpuTimeMs = 2000;
  assert.equal(score().atBudget, 2);
  events[0].$workers.cpuTimeMs++;
  events[6].$workers.cpuTimeMs++;
  assert.equal(score().failures, 2);
  events[7].$workers.outcome = 'exceededCpu';
  assert.equal(score().failures, 3);
  events.splice(6, 1);
  assert.equal(score().missing, 1);
});

test('a cache bypass or missing dynamic control invalidates the custom run even if fast', () => {
  for (const edit of [
    r => { r.custom = false; },
    r => { r.dynamic[0].prebuilt = false; },
    r => { r.dynamic[6].prebuilt = true; },
    r => { delete r.dynamic[6].prebuilt; },
    r => { r.dynamic[6].ok = false; },
    r => { r.dynamic[6].status = 500; },
    r => { r.dynamic[6].path += '&pin=x'; },
    r => { r.dynamic[6].round = 'repeat'; },
    r => { r.dynamic.splice(0, 2, ...r.dynamic.slice(6, 8)); },
    r => { r.dynamic.pop(); },
  ]) {
    const { report, events } = customProfile();
    edit(report);
    assert.equal(customProbesValid(report), false);
    assert.equal(joinInvocations(report, events, { paid: true }).failures, 2);
  }
});

test('use only the staging workers.dev target printed by this deploy', () => {
  const deployment = 'Deployed yamalverse-staging triggers (1.40 sec)\n  ' + stage;
  assert.equal(deployedOrigin(deployment + '\nCurrent Version ID: example'), stage);
  for (const log of [stage, deployment + '.other.invalid', deployment + '/foo',
    deployment + '\n  ' + prod, deployment.replace(stage, prod), deployment.replace('triggers', 'preview')]) {
    assert.throws(() => deployedOrigin(log), /no credentials sent/);
  }
});

test('home runs first, then paired documents, then staging-only probes under one run ID', async () => {
  const calls = [];
  const request = async (url, options) => {
    const { origin, pathname, search } = new URL(url);
    const path = pathname + search;
    calls.push({ origin, path, ...options });
    if (!routes.includes(path)) return probeFixture(path);
    const { html, headers } = fixture(path, origin === stage);
    return new Response(html, { headers });
  };
  const paced = [];
  const { run, dynamic } = await rehearseHosts(stage, { request, key, pace: () => paced.push(calls.length) });
  assert.deepEqual(paced, calls.flatMap((call, index) => call.origin === stage ? [index] : []));
  assert.equal(dynamic.length, 50);
  const twice = path => [path, path];
  const documents = routes.flatMap(path => Array(12).fill(path));
  assert.deepEqual(calls.map(c => c.path), [...twice('/'), ...documents, ...probes.flatMap(twice)]);
  assert.deepEqual(dynamic.map(row => [row.path, row.round, row.ok]), ['/', ...probes].flatMap(path =>
    [[path, 'first', true], [path, 'repeat', true]]));
  for (const [i, call] of calls.entries()) {
    assert.equal(call.redirect, 'manual');
    assert.equal(call.credentials, 'omit');
    if (call.origin === prod) {
      assert.ok(routes.includes(call.path));
      assert.equal(call.headers.Authorization, undefined);
      continue;
    }
    assert.equal(call.origin, stage);
    assert.equal(call.headers['sec-fetch-dest'], [browserProject, browserSearch, browserMadrid].includes(call.path) ? 'document' : undefined);
    assert.equal(call.headers['user-agent'], [project, search, madrid, liga].includes(call.path) ? 'Twitterbot/1.0' : undefined);
    assert.equal(call.headers.Authorization, 'Bearer ' + key);
    const benchmark = call.headers['X-YV-Benchmark'];
    const offset = i - 2;
    if (offset < 0) assert.equal(benchmark, run + '-home-' + i);
    else if (offset < documents.length) {
      assert.equal(benchmark, run + '-' + Math.floor(offset / 12) + '-' + Math.floor(offset / 2) % 6);
    } else assert.equal(benchmark, run + '-probe-' + (offset - documents.length));
    if (call.path.endsWith('?_rsc')) {
      assert.equal(call.headers.rsc, '1');
      assert.equal(call.headers.accept, 'text/x-component');
    }
  }
});

test('red-card shares serve the exact downloadable map, never following markup as a URL', async () => {
  const page = '/fouls-drawn?view=map&card=red';
  const tracked = page + '&utm_source=statcard&utm_medium=share';
  const mapImage = '/fouls-drawn/map/chart?locale=en&card=red&v=0123456789abcdef';
  const image = mapImage.replaceAll('&', '&amp;');
  const html = '<meta property="og:url" content="' + prod + page.replace('&', '&amp;') + '">' +
    '<meta property="og:image" content="' + prod + image + '"><meta name="twitter:image" content="' + prod + image + '">' +
    '<main><section id="foul-map"><a download="map.png" href="' + image + '">Save PNG</a></section></main>';
  const calls = [];
  let doc = html;
  const request = async url => {
    calls.push(url);
    if (url === stage + tracked) return new Response(doc, { headers: probeFixture('/').headers });
    return probeFixture(url === stage + mapImage ? chart : url.slice(stage.length));
  };
  const probe = (path = mapImage) => probeDynamic(stage, { key, run: 'maps', request, mapImage: path });
  await assert.rejects(probe('//other.invalid' + mapImage), /Invalid foul map/);
  assert.equal(calls.length, 0);
  assert.deepEqual((await probe()).filter(r => !r.ok), []);
  assert.deepEqual(calls.slice(-4), [tracked, tracked, mapImage, mapImage].map(path => stage + path));
  for (doc of [html.replace('card=red', 'card=yellow'), html.replace('twitter:image', 'other'),
    html.replace('href="/', 'href="https://other.invalid/'), html.replace('id="foul-map"', '')]) {
    assert.deepEqual((await probe()).filter(r => !r.ok).map(r => r.path), [tracked, tracked]);
  }
  assert.ok(calls.every(url => url.startsWith(stage + '/')));
});

test('dynamic probes continue after errors and never follow offsite redirects or metadata', async () => {
  const pages = [{ path: '/movement', preview: chart }, { path: '/matches/158', preview: card }];
  const calls = [];
  const request = async url => {
    calls.push(url);
    if (calls.length === 1) throw new Error(key);
    const response = probeFixture(url.slice(stage.length));
    if (response.status === 307) response.headers.set('location', prod + chart);
    return response;
  };
  const result = await probeDynamic(stage, { pages, request, key, run: 'preview' });
  assert.deepEqual(result.filter(r => !r.ok).map(r => r.path), ['/studio', '/movement/chart?locale=en', '/movement/chart?locale=en']);
  assert.equal(JSON.stringify(result).includes(key), false);
  pages[1].preview = '//elsewhere.invalid' + card;
  await assert.rejects(probeDynamic(stage, { pages, request, key, run: 'preview' }), /archived card/);
  assert.deepEqual(calls, probes.flatMap(path => [stage + path, stage + path]));
});

function fixture(path, staging) {
  const headers = new Headers({ 'Content-Type': 'text/html; charset=utf-8' });
  if (staging) {
    headers.set('X-YV-Page', 'prebuilt');
    headers.set('X-Robots-Tag', 'noindex, nofollow');
    headers.set('CF-Ray', '88aabbccddeeff11-SJC');
  }
  const image = prod + (path === '/matches/158' ? card : chart.replace('&', '&amp;'));
  const html = '<html><head></head><body><main><h1>Match</h1>Goals: ' +
    (staging ? '1' : '<!-- -->1<script>hydration()</script>') + '</main>' +
    '<title>Yamal stats</title><link href="' + prod + path + '" rel="canonical">' +
    '<meta content="' + image + '" property="og:image"/>' +
    '<meta name="twitter:image" content="' + image + '"/></body></html>';
  return { html, headers };
}

test('serial pairs alternate, only staging receives credentials, statistics omit first observations', async () => {
  const calls = [];
  let time = 0;
  const result = await compareHosts(stage, { key, now: () => time, request: async (url, options) => {
    const { origin, pathname } = new URL(url);
    const cf = origin === stage;
    const round = Math.floor(calls.length / 2) % 6;
    calls.push({ origin, pathname, options, start: time });
    time += [1000, 70, 20, 50, 10, 25][round];
    const { html, headers } = fixture(pathname, cf);
    const response = new Response(html, { headers });
    response.text = async () => {
      await Promise.resolve();
      time += 12;
      return html;
    };
    return response;
  } });
  assert.equal(calls.length, 72);
  assert.deepEqual(result.results.map(row => row.path), routes);
  let elapsed = 0;
  for (const [i, { origin, pathname, options, start }] of calls.entries()) {
    const index = Math.floor(i / 12);
    const round = Math.floor(i / 2) % 6;
    assert.equal(start, elapsed);
    elapsed += [1000, 70, 20, 50, 10, 25][round] + 12;
    assert.equal(pathname, routes[index]);
    assert.equal(origin, (index + round + i) % 2 === 0 ? prod : stage);
    assert.equal(options.method, 'GET');
    assert.equal(options.credentials, 'omit');
    assert.equal(options.redirect, 'manual');
    assert.ok(options.signal instanceof AbortSignal);
    const headers = new Headers(options.headers);
    assert.equal(headers.get('authorization'), origin === stage ? 'Bearer ' + key : null);
    assert.equal(headers.get('x-yv-benchmark'), origin === stage ? result.run + '-' + index + '-' + round : null);
    if (origin === prod) assert.ok(!JSON.stringify(options).includes(key));
  }
  assert.ok(!JSON.stringify(result).includes(key));
  for (const page of result.results) {
    assert.deepEqual(page.vercel, {
      first: { ttfb: 1000, total: 1012 }, median: { ttfb: 25, total: 37 }, p95: { ttfb: 70, total: 82 },
    });
    assert.deepEqual(page.cloudflare, page.vercel);
    assert.deepEqual(page.rays, Array(6).fill({ id: '88aabbccddeeff11', colo: 'SJC' }));
  }
});

test('probes detect wrong page selection, lost projects, irrelevant metadata and private data', async () => {
  for (const [path, change] of [
    ['/', r => r.headers.delete('x-yv-page')],
    ['/', r => { r.body = '<main>Missing home revision</main>'; }],
    ['/studio', r => r.headers.delete('x-yv-page')],
    ['/studio', r => { r.body = r.body.replace('data-yv-studio="public"', ''); }],
    ['/studio', r => { r.body = r.body.replace('race-preview', 'empty'); }],
    ['/top-right-lamine', r => { r.body = '<main>Unavailable</main>'; }],
    ['/studio?graphic=top-right', r => { r.body = r.body.replace('public', 'private'); }],
    ['/studio?graphic=top-right&chart=radar', r => { r.body = r.body.replace('radar', 'scatter'); }],
    [browserSearch, r => r.headers.delete('x-yv-shell')],
    [browserProject, r => { r.body = r.body.replace('studio', 'big-games'); }],
    ['/teammates', r => { r.body = r.body.replace('Pedri', ''); }],
    [project, r => { r.body = r.body.replace('Ronaldo', 'Messi'); }],
    [project, r => { r.body += '<canvas></canvas>'; }],
    [project, r => { r.body = r.body.replace('data-yv-studio="public"', 'data-yv-studio="private"'); }],
    [project, r => r.headers.delete('x-yv-page')],
    [browserProject, r => { r.body = r.body.replace('100 games', '10 games'); }],
    [project, r => r.headers.set('x-yv-result', 'prepared')],
    [search, r => { r.body = r.body.replace('q=England', 'q=France'); }],
    [search, r => { r.body = r.body.replace(prod, stage); }],
    [search, r => r.headers.delete('x-yv-page')],
    [search, r => r.headers.set('x-yv-result', 'indexed')],
    [browserSearch, r => { r.body = r.body.replace('Assists: 3', 'Assists: –'); }],
    [search, r => { r.body = r.body.replace('vs England', 'vs France'); }],
    [madrid, r => { r.body = r.body.replace('2024/25', '2023/24'); }],
    [madrid, r => r.headers.set('x-yv-result', 'indexed')],
    [browserMadrid, r => { r.body = r.body.replace('team=club', 'team=all'); }],
    [pitch, r => { r.body = '<main><script><button>On the pitch</button></script></main>'; }],
    [pitch, r => r.headers.delete('x-yv-result')],
    [pitch, r => { r.body = r.body.replace('aria-pressed="true"', 'aria-pressed="false"'); }],
    [pitch, r => { r.body = r.body.replace('data-yv-teammate=', 'data-other='); }],
    [pitch, r => { r.body = r.body.replace('Pedri', 'Cubarsí'); }],
    [pitch, r => { r.body = r.body.replace('og:image', 'invalid'); }],
    [pitch, r => { r.body = r.body.replace('twitter:image', 'invalid'); }],
    [pedriGraphic, r => r.headers.delete('x-yv-graphic')],
    [liga, r => { r.body = r.body.replace('competition=laliga', 'competition=ucl'); }],
    [liga, r => { r.body = r.body.replace('2024/25', '2023/24'); }],
    [liga, r => { r.body = r.body.replace('>28<', '>31<'); }],
    [liga, r => { r.body = r.body.replace('>Starts</button>', '>On the pitch</button>'); }],
    [liga, r => { r.body = r.body.replace(ligaGraphic, pedriGraphic); }],
    [ligaGraphic, r => r.headers.delete('x-yv-graphic')],
    [graphic, r => r.headers.delete('x-yv-graphic')],
    [workspace, r => { r.status = 200; }],
    [workspace, r => { r.body = key; }],
    [workspace, r => r.headers.set('set-cookie', key)],
    [workspace, r => r.headers.delete('cache-control')],
    [workspace, r => r.headers.delete('x-robots-tag')],
  ]) {
    const request = async url => {
      const target = url.slice(stage.length);
      const response = probeFixture(target);
      if (target !== path) return response;
      const altered = { status: response.status, headers: response.headers, body: await response.text() };
      change(altered);
      return new Response(altered.body, altered);
    };
    const results = await probeDynamic(stage, { request, run: 'negative', key, cold: path === '/' });
    assert.deepEqual(results.filter(r => !r.ok).map(r => r.path), [path, path], String(change));
    assert.equal(JSON.stringify(results).includes(key), false);
  }
});

test('untrusted URLs and missing or malformed keys fail before any traffic', async () => {
  let count = 0;
  const request = () => { count++; };
  for (const url of [
    prod, stage + '.example.org', stage + '/redirect', stage + '@evil.invalid', stage + ':3000',
    stage + '?other=1', stage.replace('https', 'http'), stage.replace('demo-account', 'account.fake'),
    stage.replace('demo-account', '-account'), 'https://staging.demo.workers.dev',
    'http://localhost:8788', 'http://127.0.0.1:8787', local + '/..', undefined,
  ]) {
    await assert.rejects(compareHosts(url, { key, request }), /origin/);
    await assert.rejects(probeDynamic(url, { key, request }), /origin/);
    await assert.rejects(rehearseHosts(url, { key, request }), /origin/);
  }
  for (const bad of ['', 'foo bar', 'key\r\nHost:other', null, 123]) {
    await assert.rejects(compareHosts(stage, { key: bad, request }), /YV_REHEARSAL_KEY/);
    await assert.rejects(probeDynamic(stage, { key: bad, request }), /YV_REHEARSAL_KEY/);
    await assert.rejects(rehearseHosts(stage, { key: bad, request }), /YV_REHEARSAL_KEY/);
  }
  await assert.rejects(probeDynamic(stage, { request }), /YV_REHEARSAL_KEY/);
  await assert.rejects(rehearseHosts(stage, { request }), /YV_REHEARSAL_KEY/);
  assert.equal(count, 0);
});

test('never follows a redirect or echoes diagnostics containing the token', async () => {
  let count = 0;
  await assert.rejects(compareHosts(local, { key, request: async url => {
    count++;
    if (url.startsWith(local)) return Response.redirect('https://elsewhere.invalid/' + key, 307);
    const { headers, html } = fixture(new URL(url).pathname, false);
    return new Response(html, { headers });
  } }), /Staging .* HTTP 307/);
  assert.equal(count, 2);
  await assert.rejects(compareHosts(stage, { key, request: () => { throw Error(key); } }),
    error => !error.message.includes(key) && /request failed/.test(error.message));
});

test('rejects metadata, visible content, indexing and static-selection regressions', async () => {
  for (const [mutate, reason] of [
    [f => { f.html = f.html.replace('Yamal stats', key); }, /different title/],
    [f => { f.html = f.html.replace('Goals: 1', 'Goals: 0'); }, /different text/],
    [f => { f.html = f.html.replace('158', '157'); }, /canonical/],
    [f => { f.html = f.html.replaceAll('0123456789abcdef', key); }, /different image/],
    [f => { f.html = f.html.replace('twitter:image', 'other'); }, /social images/],
    [f => f.headers.delete('x-robots-tag'), /noindex/],
    [f => f.headers.delete('x-yv-page'), /prebuilt/],
    [f => f.headers.set('content-type', 'application/json'), /expected HTML/],
  ]) {
    await assert.rejects(compareHosts(stage, { key, request: async url => {
      const cf = url.startsWith(stage);
      const f = fixture(new URL(url).pathname, cf);
      if (cf) mutate(f);
      return new Response(f.html, { headers: f.headers });
    } }), error => !error.message.includes(key) && reason.test(error.message));
  }
});
