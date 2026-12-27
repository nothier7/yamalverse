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
  const doc = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').replace(/<!--[\s\S]*?-->/g, '');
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

function rayId(headers) {
  const ray = headers.get('cf-ray')?.match(/^([a-f0-9]{16,32})-([A-Z]{3})$/i);
  return ray ? { id: ray[1], colo: ray[2] } : null;
}

// Keep expensive render checks off Vercel. Report every failure so one CPU
// limit error does not hide the other routes in this measurement.
export async function probeDynamic(origin, { key, run, request = fetch, pages }) {
  check(origin === local || rehearsal.test(origin), 'Invalid rehearsal origin');
  const results = [];
  const chart = pages?.find(row => row.path === '/movement')?.preview;
  const card = pages?.find(row => row.path === '/matches/158')?.preview;
  if (pages) {
    check(/^\/movement\/chart\?locale=en&v=[a-f0-9]{16}$/.test(chart), 'Missing versioned chart');
    check(/^\/card-archive\/158\/[a-f0-9]{16}\/en-preview\.png$/.test(card), 'Missing archived card');
  }
  for (const path of ['/', '/studio', '/big-games?view=ranked&top=15',
    '/movement/chart?locale=en', '/cards/match/158/en-preview.png',
    ...(pages ? [chart, card, '/matches/158?_rsc'] : [])]) {
    for (const round of ['first', 'repeat']) {
      const start = performance.now();
      const result = { path, round, ok: false };
      try {
        const rsc = path.endsWith('?_rsc');
        const res = await request(origin + path, {
          headers: { Authorization: 'Bearer ' + key, 'X-YV-Benchmark': run + '-probe-' + results.length,
            ...(rsc ? { rsc: '1', accept: 'text/x-component' } : {}) },
          redirect: 'manual', credentials: 'omit', signal: AbortSignal.timeout(20000),
        });
        result.status = res.status;
        result.ray = rayId(res.headers);
        const body = Buffer.from(await res.arrayBuffer());
        result.total = Math.round(performance.now() - start);
        const type = res.headers.get('content-type') ?? '';
        const marker = rsc ? 'x-yv-navigation' :
          path.endsWith('.png') || path.startsWith('/movement/') ? 'x-yv-graphic' : 'x-yv-page';
        result.prebuilt = res.headers.get(marker) === 'prebuilt';
        if (path === '/studio') check(!res.headers.has(marker), 'Studio must stay dynamic');
        else if (path !== card) check(result.prebuilt, 'Expected prebuilt response');
        check(res.headers.get('x-robots-tag')?.includes('noindex') &&
          res.headers.get('cache-control')?.includes('no-store'), 'Missing staging guards');
        if (rsc) {
          result.ok = res.status === 200 && type.startsWith('text/x-component') &&
            body.length > 0 && !/<!doctype html>/i.test(body.toString()) && !res.headers.has('x-yv-page');
        } else if (path.endsWith('.png') || path === chart) {
          result.ok = res.status === 200 && type === 'image/png' && body.readUInt32BE(0) === 0x89504e47 &&
            body.readUInt32BE(16) === 1200 && body.readUInt32BE(20) === 630;
        } else if (path.startsWith('/movement/')) {
          const redirect = new URL(res.headers.get('location'), origin);
          result.ok = res.status === 307 && redirect.origin === origin && !redirect.hash &&
            redirect.pathname === '/movement/chart' && /^\?locale=en&v=[a-f0-9]{16}$/.test(redirect.search) &&
            (!chart || redirect.href === origin + chart);
        } else {
          result.ok = res.status === 200 && type.startsWith('text/html') && body.includes('<main');
        }
      } catch {
        result.ok = false;
      }
      results.push(result);
    }
  }
  return results;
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
        return { status: response.status, ray: rayId(response.headers) };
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
    return { ttfb, total, facts: facts(html, path, label), ray: rayId(response.headers) };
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
  key = process.env.YV_REHEARSAL_KEY, request = fetch, now = () => performance.now(), collectFailures = false,
} = {}) {
  check(typeof origin === 'string' && (origin === local || rehearsal.test(origin)), 'Invalid rehearsal origin');
  check(typeof key === 'string' && /^[\x21-\x7e]+$/.test(key), 'Missing or invalid YV_REHEARSAL_KEY');
  const run = randomUUID();
  const results = [];
  for (const [index, path] of paths.entries()) {
    const vercel = [], cloudflare = [];
    for (let round = 0; round <= repeats; round++) {
      const id = run + '-' + index + '-' + round;
      // Complete both transfers before the next pair, reversing order each time.
      const order = (index + round) % 2 ? [origin, production] : [production, origin];
      for (const host of order) {
        const samples = host === production ? vercel : cloudflare;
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
      rays: cloudflare.map(s => s.ray) });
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
