import { liveRevision } from './page-revisions.mjs';

// Only anonymous document navigations can take this path. Never use a public
// document as a substitute for Next's RSC protocol, previews or a filtered view.
const privateHeaders = ['authorization', 'cookie', 'range', 'rsc', 'next-router-prefetch',
  'next-router-state-tree', 'next-router-segment-prefetch', 'next-url', 'next-action', 'x-middleware-prefetch'];

export function anonymousPage(request) {
  return (request.method === 'GET' || request.method === 'HEAD') &&
    !privateHeaders.some(name => request.headers.has(name)) &&
    !request.headers.get('accept')?.includes('text/x-component');
}

const lifetime = 300_000;
// The build verifies every match against the same ordered archive. Keep one
// verdict per loaded manifest, never a Request, Promise or database response.
const archiveChecks = new WeakMap();

async function current({ scope, manifest, settings, cache, cacheKey, ctx, request, now }) {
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
  if (now() >= verified + lifetime ||
      (latest?.release === release && latest !== previous && latest.checked >= verified)) return false;
  if (!fresh) {
    ctx.waitUntil(cache.put(key, new Response(actual, { headers: {
      'Cache-Control': 'public, max-age=300', 'X-YV-Checked': String(verified),
    } })).catch(() => console.warn('Page revision cache write failed')));
  }
  const matches = actual === manifest.revisions[scope];
  if (scope === 'archive') archiveChecks.set(manifest, { release, checked: verified, matches });
  return matches;
}

export async function builtPage({ url, manifest, settings, env, cache, cacheKey, ctx, client, request, now = Date.now }) {
  const scope = manifest.paths[url.pathname];
  if (!scope) return null;
  try {
    if (!await current({ scope, manifest, settings, cache, cacheKey, ctx, request, now })) return null;
    const file = new URL('/_yv-pages' + url.pathname + '.html.gz', url);
    const asset = await env.ASSETS.fetch(new Request(file, { method: client.method }));
    if (asset.status !== 200 || !/^application\/(?:x-)?gzip\b/.test(asset.headers.get('content-type'))) return null;
    const headers = new Headers(manifest.headers);
    headers.set('content-type', 'text/html; charset=utf-8');
    headers.set('cache-control', 'public, max-age=0, must-revalidate');
    headers.set('vary', 'Accept-Encoding, RSC, Next-Router-State-Tree, Next-Router-Prefetch, Next-Router-Segment-Prefetch, Next-Url, Cookie, Authorization');
    headers.set('x-yv-page', 'prebuilt');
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
