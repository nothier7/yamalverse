type HostEnv = Record<string, string | undefined>;

export function isProduction(env: HostEnv = process.env) {
  // A preview must never inherit live billing or writes from the other host.
  if (env.VERCEL_ENV) return env.VERCEL_ENV === 'production';
  return env.NEXT_PUBLIC_HOSTING_PLATFORM === 'cloudflare' && env.YV_ENVIRONMENT === 'production';
}

export function clientAddress(headers: Headers, env: HostEnv = process.env) {
  const cloudflare = !env.VERCEL_ENV && env.NEXT_PUBLIC_HOSTING_PLATFORM === 'cloudflare';
  return headers.get(cloudflare ? 'cf-connecting-ip' : 'x-real-ip')?.slice(0, 64) || 'unknown';
}
