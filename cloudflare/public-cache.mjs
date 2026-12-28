import { anonymousPage, builtPage, navigation } from './pages.mjs';
import { homeChecks } from './home.mjs';
import { pitchProof } from './pitch-revision.mjs';
import { builtGraphic } from './graphics.mjs';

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
  const cachePrefix = url.origin + '/_yv-cache/' + buildId;
  const cacheKey = path => new Request(cachePrefix + path);
  if (request.method === 'POST' && url.pathname === '/api/cron/revalidate' && url.searchParams.get('phase') === 'publish') {
    const target = url.searchParams.get('target');
    const response = await run();
    // Cache API is per data centre. Other regions expire within five minutes.
    if (response.ok && target === 'home-insight') await Promise.all([...homes, ...homeChecks].map(path => cache.delete(cacheKey(path))));
    if (response.ok && target === 'top-right' && env.YV_ENVIRONMENT === 'production') await cache.delete(cacheKey(pitchProof));
    return response;
  }
  if (!['GET', 'HEAD'].includes(request.method)) return run();
  const path = url.pathname + url.search;
  if (Object.hasOwn(charts, path) || url.pathname.endsWith('/chart') ||
      url.pathname === '/big-games-preview' || url.pathname === '/teammates-preview' || url.pathname.startsWith('/cards/match/')) {
    return (await builtGraphic({ ...pages, url, env, client: request, charts, cache, cacheKey, cachePrefix, ctx })) ?? run();
  }

  const flight = navigation(request, url);
  if (!anonymousPage(request) && !flight) return run();
  // The archive contains only the free, unconfigured editor. Never hide
  // account features behind that snapshot or substitute a default project.
  if (url.pathname === '/studio' && (flight ||
      env.STUDIO_BILLING_ENABLED === 'true' || env.STUDIO_PACK_DOWNLOADS_ENABLED === 'true')) return run();
  if (pages && Object.hasOwn(pages.manifest.paths, url.pathname)) {
    const response = await builtPage({ ...pages, url, env, cache, cacheKey, cachePrefix, ctx, client: request });
    if (response) return response;
  }
  if (flight || url.search) return run();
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
