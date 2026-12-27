import { createHash, timingSafeEqual } from 'node:crypto';

function authorized(request, env) {
  const expires = Number(env.YV_PREVIEW_UNTIL);
  const auth = request.headers.get('authorization');
  if (env.YV_ENVIRONMENT !== 'staging' || !Number.isSafeInteger(expires) || expires <= Date.now() ||
      !/^[a-f0-9]{64}$/.test(env.YV_PREVIEW_DIGEST ?? '') || !/^Bearer [a-f0-9]{64}$/.test(auth ?? '')) {
    return false;
  }
  const actual = createHash('sha256').update(auth.slice(7)).digest();
  return timingSafeEqual(actual, Buffer.from(env.YV_PREVIEW_DIGEST, 'hex'));
}

const privateHeaders = {
  'Cache-Control': 'private, no-store',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Referrer-Policy': 'no-referrer',
};

// All assets also pass this gate. No account, payment, cron or analytics
// mutations are part of a staging performance check.
export async function rehearsal(request, env, ctx, app) {
  const { pathname } = new URL(request.url);
  const reject = status => new Response(null, { status, headers: privateHeaders });
  if (!['GET', 'HEAD'].includes(request.method)) return reject(405);
  if (pathname === '/robots.txt') {
    return new Response(request.method === 'GET' ? 'User-agent: *\nDisallow: /\n' : null, { headers: privateHeaders });
  }
  if (!authorized(request, env)) return reject(401);
  if (/^\/(api|_yv-pages|_yv-cache)(\/|$)/i.test(pathname)) return reject(404);

  const headers = new Headers(request.headers);
  headers.delete('authorization');
  headers.delete('cookie');
  headers.delete('x-yv-benchmark');
  const clean = new Request(request.url, { method: request.method, headers });
  const response = /^\/(?:_next\/static|card-archive|chart-archive|crests)\//.test(pathname) ||
    /^\/[\w.-]+\.(?:png|ico|svg|jpe?g|webp)$/i.test(pathname)
    ? await env.ASSETS.fetch(clean)
    : await app.fetch(clean, {
      ASSETS: env.ASSETS, WORKER_SELF_REFERENCE: env.WORKER_SELF_REFERENCE, YV_ENVIRONMENT: 'staging',
    }, ctx);
  const output = new Headers(response.headers);
  output.delete('set-cookie');
  for (const [key, value] of Object.entries(privateHeaders)) output.set(key, value);
  // The prebuilt fast path passes already compressed bytes straight through.
  const compressed = (output.get('x-yv-page') === 'prebuilt' || output.get('x-yv-navigation') === 'prebuilt') &&
    output.get('content-encoding') === 'gzip';
  return new Response(response.body, {
    status: response.status, headers: output, encodeBody: compressed ? 'manual' : 'automatic',
  });
}
