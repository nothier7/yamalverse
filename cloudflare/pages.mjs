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

async function current({ scope, revision, settings, cache, cacheKey, ctx, request }) {
  if (scope === 'build') return true;
  // One small digest per match (shared across locales), one for all aggregate
  // reports. No raw Supabase responses or site credentials in the edge cache.
  const key = cacheKey('/revision/' + scope);
  const cached = await cache.match(key);
  if (cached) return await cached.text() === revision;
  const actual = await liveRevision(settings, scope === 'archive' ? null : Number(scope), request);
  ctx.waitUntil(cache.put(key, new Response(actual, { headers: {
    'Cache-Control': 'public, max-age=300',
  } })).catch(() => console.warn('Page revision cache write failed')));
  return actual === revision;
}

export async function builtPage({ url, manifest, settings, env, cache, cacheKey, ctx, client, request }) {
  const scope = manifest.paths[url.pathname];
  if (!scope) return null;
  try {
    const revision = manifest.revisions[scope];
    if (!await current({ scope, revision, settings, cache, cacheKey, ctx, request })) return null;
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
