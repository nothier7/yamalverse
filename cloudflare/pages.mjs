import { liveRevision } from './page-revisions.mjs';
import { currentHome } from './home.mjs';

// Only anonymous document navigations can take this path. Flight has a
// separate allowlist, with its own files, MIME type and cache policy.
const privateHeaders = ['authorization', 'cookie', 'range', 'rsc', 'next-router-prefetch',
  'next-router-state-tree', 'next-router-segment-prefetch', 'next-url', 'next-action', 'x-middleware-prefetch'];

export function anonymousPage(request) {
  return (request.method === 'GET' || request.method === 'HEAD') &&
    !privateHeaders.some(name => request.headers.has(name)) &&
    !request.headers.get('accept')?.includes('text/x-component');
}

const lifetime = 300_000;
const season = /^\d{4}\/\d{2}$/;
const team = /^(?:all|club|international)$/;
const fields = {
  studio: {
    team, rival: /^(?:messi|ronaldo|both)$/, mode: /^(?:age|games)$/, stat: /^(?:ga|goals|assists)$/,
    at: /^[1-9]\d{0,5}$/, locale: /^(?:en|es|ca|fr|pt)$/,
  },
  'big-games': {
    team, season, against: season, sample: /^(?:all|equal)$/, page: /^[1-9]\d{0,3}$/,
    period: /^(?:season:\d{4}\/\d{2}|year:\d{4})$/, top: /^(?:10|15|20)$/,
    q: /^[^\p{C}]{1,80}$/u, view: /^(?:all|ranked|knockout)$/,
    round: /^(?:finals|(?:quarter|semi)-finals(?:-onward)?)$/,
  },
};

function browserShell(client, url, kind) {
  if (!kind || client.method !== 'GET' || url.search.length > 1024 ||
      client.headers.get('sec-fetch-dest') !== 'document' ||
      !client.headers.get('accept')?.includes('text/html') ||
      /bot|crawler|spider|facebookexternalhit|preview/i.test(client.headers.get('user-agent') ?? '')) return false;
  const params = url.searchParams;
  for (const [key, value] of params) {
    if (!Object.hasOwn(fields[kind], key) || !fields[kind][key].test(value) ||
        value.trim() !== value || params.getAll(key).length !== 1) return false;
  }
  return params.size > 0;
}
// The build verifies every match against the same ordered archive. Keep one
// verdict per loaded manifest, never a Request, Promise or database response.
const archiveChecks = new WeakMap();

export async function current({ scope, manifest, settings, cache, cacheKey, ctx, request, now = Date.now }) {
  if (scope === 'build') return true;
  const key = cacheKey('/revision/' + scope);
  const release = key.url.slice(0, key.url.lastIndexOf('/'));
  const started = now();
  const previous = archiveChecks.get(manifest);
  const archive = previous?.release === release ? previous : null;
  if (archive?.matches && started >= archive.checked && started < archive.checked + lifetime) return true;

  // Cache reads never restart the clock. A changed archive requires fresh
  // confirmation of individual rows, even if an older row digest is cached.
  const cached = await cache.match(key);
  const timestamp = cached?.headers.get('x-yv-checked');
  const checked = timestamp ? Number(timestamp) : NaN;
  const fresh = checked <= started && started < checked + lifetime &&
    (!archive || checked > archive.checked || (scope === 'archive' && checked === archive.checked));
  const actual = fresh ? await cached.text() :
    await liveRevision(settings, scope === 'archive' ? null : Number(scope), request);
  const verified = fresh ? checked : started;
  // An older fetch completing late must not undo a newer archive verdict.
  const latest = archiveChecks.get(manifest);
  const finished = now();
  if (finished >= verified + lifetime) return false;
  if (latest?.release === release && latest !== previous && latest.checked >= verified) {
    // Another cold request finished first. Its verified archive also covers
    // this request's row. Never overwrite that verdict with our older fetch.
    return latest.matches && finished >= latest.checked && finished < latest.checked + lifetime;
  }
  if (!fresh) {
    ctx.waitUntil(cache.put(key, new Response(actual, { headers: {
      'Cache-Control': 'public, max-age=300', 'X-YV-Checked': String(verified),
    } })).catch(() => console.warn('Page revision cache write failed')));
  }
  const matches = actual === manifest.revisions[scope];
  if (scope === 'archive') archiveChecks.set(manifest, { release, checked: verified, matches });
  return matches;
}

// Next emits a full Flight payload for these prerendered routes. Segment
// prefetches and requests with real search parameters need different bytes.
export function navigation(client, url) {
  const h = client.headers;
  return client.method === 'GET' && h.get('rsc') === '1' &&
    /^\?_rsc(?:=[\w-]{0,64})?$/.test(url.search) &&
    !['cookie', 'authorization', 'range', 'next-action', 'next-router-segment-prefetch',
      'x-middleware-prefetch', 'next-router-prefetch'].some(name => h.has(name));
}

export async function builtPage({ url, manifest, settings, env, cache, cacheKey, ctx, client, request, now = Date.now }) {
  const flight = navigation(client, url);
  const path = url.pathname;
  const variant = !flight && url.search ? manifest.variants?.[path + url.search] : null;
  const kind = manifest.shells?.[path];
  const shared = !flight && url.search && !variant && browserShell(client, url, kind);
  if (flight ? !Object.hasOwn(manifest.flight ?? {}, path) : url.search && !variant && !shared) return null;
  const scope = manifest.paths[path];
  if (!scope) return null;
  try {
    const options = { manifest, settings, cache, cacheKey, ctx, request, now };
    const archive = current({ scope, ...options });
    const [fresh, home] = await Promise.all([archive,
      manifest.homes?.[path] ? currentHome(path, options) : true]);
    if (!fresh || !home) return null;
    const stem = shared ? path + '/shared' : variant || (path === '/' ? '/index' : path);
    const file = new URL('/_yv-pages' + stem + (flight ? '.rsc.gz' : '.html.gz'), url);
    const asset = await env.ASSETS.fetch(new Request(file, { method: client.method }));
    if (asset.status !== 200 || !/^application\/(?:x-)?gzip\b/.test(asset.headers.get('content-type'))) return null;
    const headers = new Headers(manifest.headers);
    headers.set('content-type', flight ? 'text/x-component' : 'text/html; charset=utf-8');
    headers.set('cache-control', flight || shared ? 'private, no-store' : 'public, max-age=0, must-revalidate');
    headers.set('vary', 'Accept-Encoding, RSC, Next-Router-State-Tree, Next-Router-Prefetch, Next-Router-Segment-Prefetch, Next-Url, Cookie, Authorization');
    if (shared) {
      headers.set('x-yv-shell', kind);
      headers.append('vary', 'Accept, Sec-Fetch-Dest, User-Agent');
    }
    if (flight) {
      headers.set('x-yv-navigation', 'prebuilt');
      for (const [key, value] of Object.entries(manifest.flight[path])) headers.set(key, value);
    } else headers.set('x-yv-page', 'prebuilt');
    const encoding = client.headers.get('accept-encoding') ?? '';
    if (encoding.split(',').some(value => /^gzip(?:\s*;\s*q=(?:1(?:\.0+)?|0\.\d*[1-9]\d*))?$/i.test(value.trim()))) {
      headers.set('content-encoding', 'gzip');
      return new Response(asset.body, { headers, encodeBody: 'manual' });
    }
    return new Response(asset.body?.pipeThrough(new DecompressionStream('gzip')), { headers });
  } catch {
    console.warn('Page revision unavailable; using Next');
    // A missing file or unverifiable revision should never pin stale HTML.
    return null;
  }
}
