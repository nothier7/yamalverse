import { isProduction } from './hosting.ts';

export function authorizedRefresh(request: Request) {
  const secret = process.env.CRON_SECRET;
  return !!secret?.trim() && request.headers.get('authorization') === 'Bearer ' + secret;
}

export function legacyRefreshEnabled() {
  return process.env.NEXT_PUBLIC_HOSTING_PLATFORM !== 'cloudflare' && process.env.VERCEL === '1' && isProduction();
}

type Cache = Pick<typeof import('next/cache'), 'revalidatePath' | 'revalidateTag'>;

// Only the two published surfaces are eligible. No provider keys or cache paths
// cross this boundary, and the preflight cannot invalidate data.
export function refreshCache(request: Request, cache: Cache) {
  if (!authorizedRefresh(request)) return new Response('Unauthorized', { status: 401 });
  if (!isProduction()) return new Response(null, { status: 403 });
  const project = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, '');
  if (!project || request.headers.get('x-refresh-project') !== project) {
    return Response.json({ ok: false }, { status: 409 });
  }
  const params = new URL(request.url).searchParams;
  const target = params.get('target');
  const phase = params.get('phase');
  if ((target !== 'home-insight' && target !== 'top-right') ||
      (phase !== 'check' && phase !== 'publish')) {
    return Response.json({ ok: false }, { status: 400 });
  }
  if (phase === 'publish') {
    if (target === 'home-insight') cache.revalidatePath('/');
    else cache.revalidateTag('top-right', { expire: 0 });
  }
  return Response.json({ ok: true, target, revalidated: phase === 'publish' });
}
