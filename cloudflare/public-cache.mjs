import { anonymousPage, builtPage } from './pages.mjs';

// Never put API responses, filtered views, client navigations or Studio in
// this cache. Only canonical public documents already marked shared by Next.
const homes = ['/', '/es', '/fr', '/ca', '/pt'];
const documents = new Set([...homes, '/finals', '/knockouts', '/la-liga',
  '/champions-league', '/el-clasico', '/robots.txt', '/sitemap.xml']);

export async function handle(request, env, ctx, app, charts, buildId, cache, pages) {
  const run = () => app.fetch(request, env, ctx);
  const url = new URL(request.url);
  if (url.pathname.startsWith('/_yv-pages/') || url.pathname.startsWith('/_yv-cache/')) {
    return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
  }
  const cacheKey = path => new Request(url.origin + '/_yv-cache/' + buildId + path);
  if (request.method === 'POST' && url.pathname === '/api/cron/revalidate' &&
    url.searchParams.get('phase') === 'publish' && url.searchParams.get('target') === 'home-insight') {
    const response = await run();
    // Cache API is per data centre. Other regions expire within five minutes.
    if (response.ok) await Promise.all(homes.map(path => cache.delete(cacheKey(path))));
    return response;
  }
  if (!['GET', 'HEAD'].includes(request.method)) return run();
  const path = url.pathname + url.search;
  const asset = charts[path];
  if (asset) {
    // Only exact versioned requests can use the static poster. A correction
    // produces a new version, so it falls through to the live renderer.
    const file = await env.ASSETS.fetch(new Request(new URL(asset, url), { method: request.method }));
    if (file.status === 200 && file.headers.get('content-type') === 'image/png') {
      const headers = new Headers(file.headers);
      headers.set('Cache-Control', 'public, max-age=86400, s-maxage=2592000, stale-while-revalidate=86400');
      headers.set('X-YV-Graphic', 'prebuilt');
      headers.set('X-Content-Type-Options', 'nosniff');
      if (url.searchParams.get('format') === 'square') headers.set('X-Robots-Tag', 'noindex');
      return new Response(file.body, { headers });
    }
    return run();
  }

  if (!anonymousPage(request) || url.search) return run();
  if (pages && Object.hasOwn(pages.manifest.paths, path)) {
    const response = await builtPage({ ...pages, url, env, cache, cacheKey, ctx, client: request });
    return response ?? run();
  }
  if (request.method !== 'GET' || !documents.has(path)) return run();
  // Separate cache generations on every deploy, including during rollback.
  const key = cacheKey(path);
  const hit = await cache.match(key);
  if (hit) return hit;
  // Do not let request-specific headers (e.g. rewrite or prefetch hints)
  // influence a shared response.
  const response = await app.fetch(new Request(url, { headers: { accept: 'text/html' } }), env, ctx);
  const control = response.headers.get('cache-control') ?? '';
  const ttl = Number(control.match(/\bs-maxage=(\d+)/i)?.[1]);
  if (response.status === 200 && ttl > 0 && ttl <= 300 &&
      !/private|no-store|no-cache/i.test(control) && !response.headers.has('set-cookie') &&
      /^text\/(html|plain)|^application\/xml/.test(response.headers.get('content-type') ?? '')) {
    const copy = new Response(response.clone().body, response);
    // The Workers Cache API does not support Next's stale-while-revalidate.
    copy.headers.set('Cache-Control', 'public, max-age=0, s-maxage=' + ttl);
    ctx.waitUntil(cache.put(key, copy).catch(() => console.warn('Public page cache write failed')));
  }
  return response;
}
