import 'server-only';

declare global {
  interface CloudflareEnv {
    YV_PUBLIC_DB?: CloudflareEnv['NEXT_TAG_CACHE_D1'];
  }
}

export async function publicDatabase() {
  if (process.env.NEXT_PUBLIC_HOSTING_PLATFORM !== 'cloudflare' ||
      process.env.NEXT_PHASE === 'phase-production-build' || process.env.YV_ENVIRONMENT !== 'production') return;
  const { getCloudflareContext } = await import('@opennextjs/cloudflare');
  return getCloudflareContext().env.YV_PUBLIC_DB;
}
