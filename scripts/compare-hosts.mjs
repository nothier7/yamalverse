import { randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { stripVTControlCharacters } from 'node:util';

const production = 'https://www.yamalverse.com';
const local = 'http://127.0.0.1:8788';
const rehearsal = /^https:\/\/yamalverse-staging\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.workers\.dev$/;
const paths = ['/matches/158', '/big-games', '/matches', '/movement', '/passing', '/es/partidos/158'];
const repeats = 5;

// Do not include exceptions, HTML or arbitrary response headers in results.
// Either side could echo a request header in a diagnostic response.
class ComparisonError extends Error {}

function check(condition, reason) {
  if (!condition) throw new ComparisonError(reason);
}

// Never send the generated key to a caller-supplied account subdomain.
export function deployedOrigin(output) {
  const lines = stripVTControlCharacters(output).split('\n').map(line => line.trim());
  const targets = lines.filter(line => line.startsWith('https://'));
  check(targets.length === 1 && rehearsal.test(targets[0]) &&
    lines[lines.indexOf(targets[0]) - 1]?.startsWith('Deployed yamalverse-staging triggers'),
  'Cannot identify a single staging Worker from the deployment; no credentials sent');
  return targets[0];
}

function tags(html, name) {
  return Array.from(html.matchAll(new RegExp('<' + name + '\\b[^>]*>', 'gi')), ([tag]) =>
    Object.fromEntries(Array.from(tag.matchAll(/([\w:-]+)="([^"]*)"/g),
      ([, key, value]) => [key.toLowerCase(), value.replaceAll('&amp;', '&')])));
}

function facts(html, path, label) {
  // Next can stream metadata after the head. Exclude hydration data and
  // compare visible text rather than deployment-specific script and CSS IDs.
  const doc = markup(html);
  const canonicals = tags(doc, 'link').filter(tag => tag.rel === 'canonical');
  check(canonicals.length === 1 && canonicals[0].href === production + path, label + ': wrong canonical');
  const title = doc.match(/<title>([^<]+)<\/title>/i)?.[1]?.trim();
  check(title, label + ': missing title');
  const meta = tags(doc, 'meta');
  const image = meta.find(tag => tag.property === 'og:image')?.content;
  check(image?.startsWith(production + '/') && meta.find(tag => tag.name === 'twitter:image')?.content === image,
    label + ': missing or inconsistent social images');
  const main = doc.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1];
  const text = main?.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  check(text && /<h1\b/i.test(main), label + ': missing content');
  return { title, image, text };
}

function execution(headers) {
  const match = headers.get('cf-ray')?.match(/^([a-f0-9]{16,32})-([A-Z]{3})$/i);
  const sample = { ray: match ? { id: match[1], colo: match[2] } : null };
  const placement = headers.get('cf-placement');
  if (/^(local|remote)-[A-Z]{3}$/.test(placement)) sample.placement = placement;
  const pitch = headers.get('x-yv-pitch-check');
  if (pitch === 'live' || pitch === 'cache') sample.pitchCheck = pitch;
  const schedule = headers.get('x-yv-schedule-check');
  if (['build-digest', 'isolate-digest', 'parse'].includes(schedule)) sample.scheduleCheck = schedule;
  return sample;
}

// A Ray's suffix identifies ingress, not necessarily where the Worker ran.
export function frankfurtVerified({ results, dynamic }) {
  const locations = [
    ...results.flatMap(row => row.rays.map((_, i) => row.placements?.[i])),
    ...dynamic.map(row => row.placement),
  ];
  return locations.length > 0 && locations.every(value => value === 'remote-FRA');
}

export function homePairVerified([first, repeat], { marker, background }) {
  return first?.path === '/' && first.round === 'first' && first.ok === true &&
    first.revision === (marker ? 'marker' : 'full') && first.home === (background ? 'background' : 'live') &&
    repeat?.path === '/' && repeat.round === 'repeat' && repeat.ok === true &&
    repeat.revision === 'cache' && repeat.home === (background ? 'background' : 'cache');
}

// The production proof is shared by both seasons and the Studio presets.
// Only an immediate follow-up suite may inherit a previous live check.
export function pitchChecksVerified({ dynamic, custom }, fresh = true) {
  const presets = dynamic.filter(row => row.prebuilt &&
    (row.path.startsWith('/top-right-lamine') || row.path.startsWith('/studio?graphic=top-right')));
  return presets.length === (custom ? 4 : 6) && presets.every((row, index) =>
    index === 0 && row.pitchCheck === 'live' || (!fresh || index > 0) && row.pitchCheck === 'cache');
}

// Keep expensive render checks off Vercel. Report every failure so one CPU
// limit error does not hide the other routes in this measurement.
const search = '/big-games?view=ranked&top=20&q=England';
const project = '/studio?rival=ronaldo&mode=games&stat=goals&at=100';
const madrid = '/big-games?team=club&view=ranked&period=season%3A2024%2F25&q=Real+Madrid';
const englandGraphic = '/big-games-preview?locale=en&q=England&top=20&view=ranked';
const madridGraphic = '/big-games-preview?locale=en&team=club&period=season%3A2024%2F25&q=Real+Madrid&view=ranked';
const pedriGraphic = '/teammates-preview?locale=en&view=pitch&partner=250465';
const ligaQuery = 'team=club&period=2024%2F25&competition=laliga&partner=250465';
const liga = '/teammates?' + ligaQuery;
const ligaGraphic = '/teammates-preview?locale=en&' + ligaQuery;
export const sharedGraphics = [englandGraphic, madridGraphic, pedriGraphic, ligaGraphic];
export const pitch = '/teammates?view=pitch&partner=250465&utm_source=statcard&utm_medium=share';
// Different query order separates browser visits from crawler reads in logs.
const englandBrowser = '/big-games?q=England&view=ranked&top=20';
const browser = new Map([
  [englandBrowser, search],
  ['/studio?at=100&mode=games&stat=goals&rival=ronaldo', project],
  ['/big-games?q=Real+Madrid&period=season%3A2024%2F25&team=club&view=ranked', madrid],
]);
const workspace = '/api/studio/workspace';
const pitchCharts = new Map([
  ['/top-right-lamine', 'scatter'],
  ['/studio?graphic=top-right', 'scatter'],
  ['/studio?graphic=top-right&chart=radar', 'radar'],
]);
const redMap = '/fouls-drawn?view=map&card=red';
const sharedMap = redMap + '&utm_source=statcard&utm_medium=share';
export const sharedLinks = [...browser.keys(), search, project, madrid, liga];

export function sharedHeaders(path) {
  return browser.has(path) ? { 'sec-fetch-dest': 'document', accept: 'text/html' }
    : { 'user-agent': 'Twitterbot/1.0', accept: 'text/html' };
}

function markup(html) {
  return html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').replace(/<!--[\s\S]*?-->/g, '');
}

export function selectedResult(path, headers, html) {
  const selection = browser.get(path) ?? path;
  const doc = markup(html);
  if (headers.get('x-yv-page') !== 'prebuilt' || headers.has('set-cookie')) return false;
  if (selection === pitch || selection === liga) {
    const meta = tags(doc, 'meta');
    const field = (key, value) => {
      const matches = meta.filter(tag => (tag.property ?? tag.name) === key);
      return matches.length === 1 && matches[0].content === value;
    };
    const query = selection === liga ? ligaQuery : 'view=pitch&partner=250465';
    const image = production + (selection === liga ? ligaGraphic : pedriGraphic);
    const main = doc.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? '';
    const text = main.replace(/<[^>]+>/g, '');
    if (selection === liga) {
      const rows = Array.from(main.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g), ([, row]) =>
        row.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
      if (!text.includes('2024/25 · La Liga') || !rows.includes('28 Starts 3')) return false;
    }
    return headers.get('x-yv-result') === 'prepared' &&
      tags(main, 'div').some(tag => tag['data-yv-teammate'] === query) &&
      /<button\b[^>]*aria-pressed="true"[^>]*>(On the pitch|Starts)<\/button>/.exec(main)?.[1] ===
        (selection === liga ? 'Starts' : 'On the pitch') &&
      text.includes('Yamal × Pedri') &&
      field('og:url', production + '/teammates?' + query) &&
      field('og:image', image) && field('twitter:image', image);
  }
  const kind = selection === project ? 'studio' : 'big-games';
  if (headers.get('x-yv-shell') !== kind ||
      headers.get('x-yv-result') !== (selection === project ? 'indexed' : 'prepared') ||
      !doc.includes('data-yv-shell="' + kind + '"') || /<canvas\b|id="race-preview"/i.test(doc)) return false;
  if (kind === 'studio' ? !/<main\b[^>]* data-yv-studio="public"/.test(doc) : doc.includes('data-yv-studio=')) return false;
  const summary = doc.match(/<section data-yv-result="(studio|big-games)"><p( lang="en")?>([^<]+)<\/p>/);
  if (summary?.[1] !== kind) return false;
  const images = tags(doc, 'meta').filter(tag => tag.property === 'og:image');
  if (images.length !== 1) return false;
  const image = images[0].content;
  if (selection === project) return image === production + '/og-image.jpeg' && !!summary[2] &&
    summary[3] === 'First 100 games · Club &amp; country · Goals · Yamal 21 / Ronaldo 17';
  const england = selection === search;
  const graphic = england ? englandGraphic : madridGraphic;
  const context = england ? 'vs England · Top 20 opponents' : '2024/25 · vs Real Madrid · Top 10 opponents';
  return image === production + graphic && summary[3].includes(context) &&
    / · Games: [1-9]\d* · Goals: \d+ · Assists: \d+(?: · |$)/.test(summary[3]);
}

export async function probeDynamic(origin, { key, run, request = fetch, pace, pages, cold = false, expired = false, mapImage }) {
  check(origin === local || rehearsal.test(origin), 'Invalid rehearsal origin');
  check(typeof key === 'string' && /^[\x21-\x7e]+$/.test(key), 'Missing or invalid YV_REHEARSAL_KEY');
  const results = [];
  const chart = pages?.find(row => row.path === '/movement')?.preview;
  const card = pages?.find(row => row.path === '/matches/158')?.preview;
  if (pages) {
    check(/^\/movement\/chart\?locale=en&v=[a-f0-9]{16}$/.test(chart), 'Missing versioned chart');
    check(/^\/card-archive\/158\/[a-f0-9]{16}\/en-preview\.png$/.test(card), 'Missing archived card');
  }
  if (mapImage !== undefined) check(/^\/fouls-drawn\/map\/chart\?locale=en&card=red&v=[a-f0-9]{16}$/.test(mapImage),
    'Invalid foul map image');
  const probes = expired ? ['/', englandBrowser, search, englandGraphic] : cold ? ['/'] : ['/studio', '/big-games?view=ranked&top=15',
    '/movement/chart?locale=en', '/cards/match/158/en-preview.png',
    ...sharedLinks, ...sharedGraphics, '/teammates', pitch, workspace, ...(pages ? [chart, card, '/matches/158?_rsc'] : []),
    ...pitchCharts.keys(), ...(mapImage ? [sharedMap, mapImage] : [])];
  for (const path of probes) {
    for (const round of ['first', 'repeat']) {
      await pace?.();
      const start = performance.now();
      const result = { path, round, ok: false };
      try {
        const rsc = path.endsWith('?_rsc');
        const res = await request(origin + path, {
          headers: { Authorization: 'Bearer ' + key, 'X-YV-Benchmark': run + (cold ? '-home-' : '-probe-') + results.length,
            ...(sharedLinks.includes(path) ? sharedHeaders(path) : {}),
            ...(rsc ? { rsc: '1', accept: 'text/x-component' } : {}) },
          redirect: 'manual', credentials: 'omit', signal: AbortSignal.timeout(20000),
        });
        result.status = res.status;
        Object.assign(result, execution(res.headers));
        const revision = res.headers.get('x-yv-archive-check');
        const verification = res.headers.get('x-yv-home-check');
        if (path === '/' && ['live', 'cache', 'background'].includes(verification)) result.home = verification;
        if (path === '/' && ['marker', 'full', 'cache'].includes(revision)) result.revision = revision;
        const body = Buffer.from(await res.arrayBuffer());
        result.total = Math.round(performance.now() - start);
        const type = res.headers.get('content-type') ?? '';
        const image = path.endsWith('.png') || path === chart || path === mapImage || sharedGraphics.includes(path);
        const marker = rsc ? 'x-yv-navigation' :
          image || path.startsWith('/movement/') ? 'x-yv-graphic' : 'x-yv-page';
        result.prebuilt = res.headers.get(marker) === 'prebuilt';
        if (path === workspace) check(!res.headers.has(marker), 'Expected bypass');
        else if (path !== card) check(result.prebuilt, 'Expected prebuilt response');
        check(res.headers.get('x-robots-tag')?.includes('noindex') &&
          res.headers.get('cache-control')?.includes('no-store'), 'Missing staging guards');
        check(!res.headers.has('set-cookie'), 'Unexpected staging cookie');
        if (path === workspace) {
          result.ok = res.status === 404 && !body.length;
        } else if (rsc) {
          result.ok = res.status === 200 && type.startsWith('text/x-component') &&
            body.length > 0 && !/<!doctype html>/i.test(body.toString()) && !res.headers.has('x-yv-page');
        } else if (image) {
          result.ok = res.status === 200 && type === 'image/png' && body.readUInt32BE(0) === 0x89504e47 &&
            body.readUInt32BE(16) === 1200 && body.readUInt32BE(20) === 630;
        } else if (path.startsWith('/movement/')) {
          const redirect = new URL(res.headers.get('location'), origin);
          result.ok = res.status === 307 && redirect.origin === origin && !redirect.hash &&
            redirect.pathname === '/movement/chart' && /^\?locale=en&v=[a-f0-9]{16}$/.test(redirect.search) &&
            (!chart || redirect.href === origin + chart);
        } else {
          const html = body.toString();
          result.ok = res.status === 200 && type.startsWith('text/html') && html.includes('<main') &&
            !html.includes('role="alert"') && !html.includes('NEXT_HTTP_ERROR_FALLBACK');
          if (path === '/') result.ok &&= /data-yv-home="[a-f0-9]{64}"/.test(html);
          if (sharedLinks.includes(path) || path === pitch) result.ok &&= selectedResult(path, res.headers, html);
          if (path === sharedMap) {
            const doc = markup(html);
            const meta = tags(doc, 'meta');
            const field = name => meta.find(tag => (tag.property ?? tag.name) === name)?.content;
            result.ok &&= doc.includes('id="foul-map"') && field('og:url') === production + redMap &&
              field('og:image') === production + mapImage && field('twitter:image') === production + mapImage &&
              tags(doc, 'a').some(tag => tag.href === mapImage && tag.download);
          }
          if (path === '/teammates') result.ok &&= html.includes('Cubarsí') && html.includes('Pedri') &&
            html.includes('rel="canonical" href="' + production + path + '"');
          if (path === '/studio') result.ok &&= html.includes('data-yv-studio="public"') && html.includes('id="race-preview"');
          if (pitchCharts.has(path)) {
            const main = markup(html).match(/<main\b[^>]*>/)?.[0] ?? '';
            const chart = main.match(/data-yv-pitch="(scatter|radar):2026:\d{4}-\d\d-\d\d"/)?.[1];
            result.ok &&= chart === pitchCharts.get(path) &&
              (!path.startsWith('/studio') || main.includes('data-yv-studio="public"'));
          }
        }
      } catch {
        result.ok = false;
      }
      results.push(result);
    }
  }
  return results;
}

// Keep a non-preset control as the archive grows. Never count a default
// document or an HTTP 200 containing an empty chart as support for a filter.
export async function profileCustom(origin, { key, request = fetch, pace }) {
  check(origin === local || rehearsal.test(origin), 'Invalid rehearsal origin');
  check(/^[a-f0-9]{64}$/.test(key), 'Invalid staging credential');
  const run = randomUUID(), dynamic = [];
  const filters = 'season=2025&league=La+Liga&chart=radar&minutes=900';
  const map = '/shooting/shot-map?part=left&goals=1';
  const control = '/top-right-lamine?' + filters + '&pair=progression';
  const paths = ['/top-right-lamine?' + filters, '/studio?graphic=top-right&' + filters, map, control];
  let poster;
  for (const path of paths) {
    for (const round of ['first', 'repeat']) {
      await pace?.();
      const start = performance.now();
      const row = { path, round, ok: false };
      try {
        const res = await request(origin + path, {
          headers: { authorization: 'Bearer ' + key, 'x-yv-benchmark': run + '-custom-' + dynamic.length },
          redirect: 'manual', credentials: 'omit', signal: AbortSignal.timeout(20000),
        });
        row.status = res.status;
        Object.assign(row, execution(res.headers));
        const image = path === poster;
        row.prebuilt = res.headers.get(image ? 'x-yv-graphic' : 'x-yv-page') === 'prebuilt';
        const body = Buffer.from(await res.arrayBuffer());
        check(res.status === 200 && res.headers.get('cache-control')?.includes('no-store') &&
          res.headers.get('x-robots-tag')?.includes('noindex') && !res.headers.has('set-cookie'), 'Staging guards');
        if (image) {
          row.ok = res.headers.get('content-type') === 'image/png' && body.readUInt32BE(0) === 0x89504e47 &&
            body.readUInt32BE(16) === 1200 && body.readUInt32BE(20) === 630;
        } else {
          const doc = markup(body.toString());
          check(res.headers.get('content-type')?.startsWith('text/html') && doc.includes('<main') &&
            !doc.includes('role="alert"') && !doc.includes('NEXT_HTTP_ERROR_FALLBACK'), 'Invalid report');
          if (path === map) {
            const url = tags(doc, 'meta').find(t => t.property === 'og:image')?.content;
            check(url?.startsWith(production + '/'), 'Invalid poster origin');
            const selected = url.slice(production.length);
            check(/^\/shooting\/shot-map\/chart\?part=left&goals=1&locale=en&v=[a-f0-9]{16}$/.test(selected), 'Wrong shot-map filters');
            if (!poster) {
              poster = selected;
              paths.push(poster);
            }
            row.ok = poster === selected;
          } else {
            const studio = path.startsWith('/studio');
            const prefix = studio ? '/top-right-lamine?' : '/studio?graphic=top-right&';
            const link = tags(doc, 'a').find(a => a.href?.startsWith(prefix));
            const query = new URLSearchParams(link?.href?.slice(prefix.length));
            row.ok = /<main\b[^>]*data-yv-pitch="radar:2025:\d{4}-\d\d-\d\d"/.test(doc) &&
              (studio ? /<canvas\b[^>]*role="img"/ : /<svg\b[^>]*role="img"/).test(doc) &&
              [...new URLSearchParams(filters)].every(([k, v]) => query.getAll(k).length === 1 && query.get(k) === v) &&
              query.get('pair') === (path === control ? 'progression' : 'dribbles');
          }
        }
      } catch {
        row.ok = false;
      }
      dynamic.push({ ...row, total: Math.round(performance.now() - start) });
    }
  }
  return { run, custom: true, results: [], dynamic };
}

export async function afterExpiry(origin, options) {
  const run = randomUUID();
  const dynamic = await probeDynamic(origin, { ...options, run, expired: true });
  return { run, expired: true, results: [], dynamic };
}

export async function refreshProbe(origin, { key, request = fetch }) {
  check(typeof origin === 'string' && rehearsal.test(origin), 'Invalid rehearsal origin');
  const path = '/_yv-profile/refresh';
  const response = await request(origin + path, { redirect: 'manual', credentials: 'omit',
    signal: AbortSignal.timeout(12000), headers: { authorization: 'Bearer ' + key } });
  const sample = execution(response.headers);
  check(response.status === 204 && !response.body && sample.ray &&
    response.headers.get('x-robots-tag')?.includes('noindex') &&
    response.headers.get('cache-control')?.includes('no-store') && !response.headers.has('set-cookie'),
    'Background home check failed or snapshot changed: ' + response.status);
  return { path, ...sample, ok: true, status: response.status };
}

export async function profileHome(origin, { key, request = fetch, pace }) {
  check(typeof origin === 'string' && rehearsal.test(origin), 'Invalid rehearsal origin');
  check(typeof key === 'string' && /^[\x21-\x7e]+$/.test(key), 'Missing or invalid YV_REHEARSAL_KEY');
  const run = randomUUID(), dynamic = [];
  const tasks = ['gate', 'asset', 'marker', 'insight', 'schedule'];
  // Rotate the starting point so each dependency goes first once.
  for (let round = 0; round < tasks.length; round++) {
    for (const name of tasks) {
      await pace?.();
      const path = '/_yv-profile/' + name;
      const row = { path, round, ok: false };
      try {
        const res = await request(origin + path, { redirect: 'manual', credentials: 'omit',
          signal: AbortSignal.timeout(12000), headers: { authorization: 'Bearer ' + key } });
        row.status = res.status;
        Object.assign(row, execution(res.headers));
        row.ok = res.status === 204 && !res.body && res.headers.get('x-robots-tag')?.includes('noindex') === true &&
          res.headers.get('cache-control')?.includes('no-store') === true && !res.headers.has('set-cookie');
        await res.body?.cancel();
      } catch { row.ok = false; }
      dynamic.push(row);
    }
    tasks.push(tasks.shift());
  }
  return { run, profile: true, results: [], dynamic };
}

// Home must be the first document after deployment. Otherwise the archive
// check costs are attributed to a report and invisible in homepage timings.
export async function rehearseHosts(origin, options) {
  const run = randomUUID();
  const home = await probeDynamic(origin, { ...options, run, cold: true });
  const report = await compareHosts(origin, { ...options, run });
  const rest = await probeDynamic(origin, { ...options, run, pages: report.results });
  return { ...report, dynamic: [...home, ...rest] };
}

async function sample({ origin, path, key, id, request, now, collectFailures }) {
  const staging = origin !== production;
  const label = (staging ? 'Staging ' : 'Production ') + path;
  const headers = { accept: 'text/html' };
  if (staging) {
    headers.Authorization = 'Bearer ' + key;
    headers['X-YV-Benchmark'] = id;
  }
  const options = { method: 'GET', credentials: 'omit', redirect: 'manual',
    headers, signal: AbortSignal.timeout(15000) };
  const start = now();
  try {
    const response = await request(origin + path, options);
    const ttfb = now() - start;
    if (response.status !== 200) {
      await response.body?.cancel();
      if (staging && collectFailures) {
        return { status: response.status, ...execution(response.headers) };
      }
      throw new ComparisonError(label + ': HTTP ' + response.status);
    }
    const html = await response.text();
    const total = now() - start;
    const header = name => response.headers.get(name) ?? '';
    check(/^text\/html\b/i.test(header('content-type')), label + ': expected HTML');
    const noindex = /\bnoindex\b/i.test(header('x-robots-tag'));
    if (staging) {
      check(noindex, label + ': missing X-Robots-Tag noindex');
      check(header('x-yv-page') === 'prebuilt', label + ': expected prebuilt page');
    } else {
      check(!noindex, label + ': unexpected noindex');
    }
    return { ttfb, total, facts: facts(html, path, label), ...execution(response.headers) };
  } catch (error) {
    if (error instanceof ComparisonError) throw error;
    throw new ComparisonError(label + ': request failed or timed out');
  }
}

function times([first, ...warm]) {
  const round = value => Math.round(value * 10) / 10;
  function percentile(field, fraction) {
    const sorted = warm.map(s => s[field]).sort((a, b) => a - b);
    return round(sorted[Math.ceil(fraction * sorted.length) - 1]);
  }
  return {
    first: { ttfb: round(first.ttfb), total: round(first.total) },
    median: { ttfb: percentile('ttfb', 0.5), total: percentile('total', 0.5) },
    p95: { ttfb: percentile('ttfb', 0.95), total: percentile('total', 0.95) },
  };
}

export async function compareHosts(origin, {
  key = process.env.YV_REHEARSAL_KEY, request = fetch, now = () => performance.now(), collectFailures = false, run = randomUUID(), pace,
} = {}) {
  check(typeof origin === 'string' && (origin === local || rehearsal.test(origin)), 'Invalid rehearsal origin');
  check(typeof key === 'string' && /^[\x21-\x7e]+$/.test(key), 'Missing or invalid YV_REHEARSAL_KEY');
  const results = [];
  for (const [index, path] of paths.entries()) {
    const vercel = [], cloudflare = [];
    for (let round = 0; round <= repeats; round++) {
      const id = run + '-' + index + '-' + round;
      // Complete both transfers before the next pair, reversing order each time.
      const order = (index + round) % 2 ? [origin, production] : [production, origin];
      for (const host of order) {
        const samples = host === production ? vercel : cloudflare;
        if (host === origin) await pace?.();
        samples.push(await sample({ origin: host, path, key, id, request, now, collectFailures }));
      }
      if (cloudflare[round].status) continue;
      for (const field of ['title', 'image', 'text']) {
        check(vercel[round].facts[field] === cloudflare[round].facts[field], path + ': different ' + field);
      }
    }
    const failed = cloudflare.flatMap((s, round) => s.status ? [{ round, status: s.status }] : []);
    const image = vercel[0].facts.image.slice(production.length);
    const preview = /^\/(movement\/chart\?locale=en&v=[a-f0-9]{16}|card-archive\/158\/[a-f0-9]{16}\/en-preview\.png)$/.test(image)
      ? image : undefined;
    results.push({ path, preview, vercel: times(vercel), cloudflare: failed.length ? null : times(cloudflare), failed,
      rays: cloudflare.map(s => s.ray), placements: cloudflare.map(s => s.placement ?? null) });
  }
  return { run, origin, repeats, results };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    check(process.argv.length === 3, 'Usage: node scripts/compare-hosts.mjs <rehearsal-origin>');
    const report = await compareHosts(process.argv[2]);
    console.log('HTTP milliseconds; first observation is not necessarily cold. Repeat p95 = slowest of five.');
    console.log('Client latency, not Worker CPU. Match X-YV-Benchmark to run-pathIndex-round (zero based).');
    console.log(JSON.stringify(report, null, 2));
  } catch (error) {
    console.error(error instanceof ComparisonError ? error.message : 'Host comparison failed');
    process.exitCode = 1;
  }
}
