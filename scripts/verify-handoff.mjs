import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const origin = 'https://www.yamalverse.com';
const sample = '/chance-creation?view=zones';
const files = /^\/_next\/static\/(immutable\/)?(?:chunks\/[\w.-]+\.(?:js|css)|media\/[\w.-]+\.woff2)$/;
const types = { js: /^(?:text|application)\/javascript$/, css: /^text\/css$/, woff2: /^font\/woff2$/ };

function requireCheck(ok, message) {
  if (!ok) throw Error(message);
}

// Only accept first-party static files. Never follow links from HTML or a
// previous report to a different origin, API, arbitrary query or redirect.
function validate(paths, legacy, requireFont = true) {
  requireCheck(paths.length && paths.length <= 120 && paths.every(path =>
    typeof path === 'string' && files.test(path) && path.startsWith('/_next/static/immutable/') === legacy
  ), 'Unexpected static asset paths');
  for (const ext of Object.keys(types)) {
    if (ext === 'woff2' && !requireFont) continue;
    requireCheck(paths.some(path => path.endsWith('.' + ext)), 'Missing ' + ext + ' references');
  }
}

export function assets(html, legacy) {
  const paths = new Set();
  for (const [, path] of html.matchAll(/<(?:script|link)\b[^>]*?\s(?:src|href)="(\/_next\/static\/[^"]+)"/gi)) {
    if (/\.(js|css|woff2)(?:[?#]|$)/.test(path)) paths.add(path);
  }
  // Only some routes preload the common fonts in the document head.
  validate([...paths], legacy, false);
  return [...paths];
}

export async function verifyHandoff(mode, previous, request = fetch) {
  const worker = mode === 'worker';
  requireCheck(worker || mode === 'vercel', 'Expected vercel or worker');
  if (worker || previous !== undefined) {
    requireCheck(previous?.host === 'vercel' && previous.assets, 'Expected a Vercel baseline');
    const priorPaths = Object.keys(previous.assets);
    validate(priorPaths, true);
    requireCheck(previous.current === priorPaths.length, 'Incomplete Vercel baseline');
    requireCheck(Object.values(previous.assets).every(hash => typeof hash === 'string' && /^[a-f0-9]{64}$/.test(hash)),
      'Invalid baseline digest');
  }
  const get = (url) => request(url, { redirect: 'manual', credentials: 'omit', signal: AbortSignal.timeout(15000) });
  const redirect = await get('https://yamalverse.com' + sample);
  await redirect.body?.cancel();
  requireCheck(redirect.status === 308 && redirect.headers.get('location') === origin + sample, 'Broken apex redirect');
  const current = new Set();
  for (const path of ['/', '/studio', '/big-games', '/matches/158']) {
    const response = await get(origin + path);
    const html = await response.text();
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    requireCheck(response.status === 200 && (canonical === origin + path || (path === '/' && canonical === origin)),
      'Wrong public document: ' + path);
    requireCheck(worker
      ? response.headers.has('cf-ray') && response.headers.get('x-yv-page') === 'prebuilt'
      : response.headers.has('x-vercel-id') && !response.headers.has('x-yv-page'), 'Wrong host: ' + path);
    for (const url of assets(html, !worker)) current.add(url);
  }
  validate([...current], !worker);
  const prior = previous?.assets ?? {};
  const paths = [...new Set([...Object.keys(prior), ...current])];
  const fingerprints = {};
  // Bound concurrency; compare decoded bytes, not CDN compression settings.
  for (let i = 0; i < paths.length; i += 4) {
    await Promise.all(paths.slice(i, i + 4).map(async path => {
      const res = await get(origin + path);
      const mime = res.headers.get('content-type')?.split(';')[0];
      requireCheck(res.status === 200 && types[path.split('.').at(-1)].test(mime), 'Broken asset: ' + path);
      const bytes = new Uint8Array(await res.arrayBuffer());
      const hash = createHash('sha256').update(bytes).digest('hex');
      requireCheck(bytes.length && (!prior[path] || prior[path] === hash), 'Changed asset: ' + path);
      if (current.has(path)) fingerprints[path] = hash;
    }));
  }
  return { host: mode, current: current.size, legacyVerified: Object.keys(prior).length, assets: fingerprints };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , mode, file] = process.argv;
  const baseline = file ? JSON.parse(await readFile(file, 'utf8')) : undefined;
  console.log(JSON.stringify(await verifyHandoff(mode, baseline)));
}
