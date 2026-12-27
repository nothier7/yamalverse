import type { SupabaseClient } from '@supabase/supabase-js';
import { SITE_ORIGIN } from './siteOrigin.ts';
import { clientAddress, isProduction } from './hosting.ts';

const limit = 1024;

function reply(status: number) {
  const headers = new Headers({ 'Cache-Control': 'no-store' });
  if (status === 429) headers.set('Retry-After', '60');
  return Response.json({ ok: status === 200 }, { status, headers });
}

function readSignup(value: unknown) {
  if (!value || typeof value !== 'object' || Object.keys(value).length !== 3 ||
    !('consent' in value && value.consent === true) ||
    !('website' in value && value.website === '') ||
    !('email' in value && typeof value.email === 'string')) return null;

  const email = value.email.trim().toLowerCase();
  const [local, domain, extra] = email.split('@');
  if (!local || !domain || extra !== undefined || email.length > 254 || local.length > 64 ||
    !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(local) || local.startsWith('.') ||
    local.endsWith('.') || local.includes('..')) return null;
  const labels = domain.split('.');
  const suffix = labels.at(-1) ?? '';
  if (labels.length < 2 || suffix.length < 2 || !/[a-z]/.test(suffix) ||
    !labels.every(part => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(part))) return null;
  return { email };
}

// Enforce the same limit for streamed requests, even with no Content-Length.
async function readBody(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  try {
    const data = new Uint8Array(limit);
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (size + value.byteLength > limit) {
        void reader.cancel().catch(() => {});
        return 'oversize';
      }
      data.set(value, size);
      size += value.byteLength;
    }
    const body = new TextDecoder('utf-8', { fatal: true }).decode(data.subarray(0, size));
    return readSignup(JSON.parse(body));
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export function createWaitlistHandler(getClient: () => SupabaseClient) {
  // Per-instance backstop only. No IPs are logged or sent to the database.
  let minute = 0;
  const attempts = new Map<string, number>();
  return async function POST(request: Request) {
    const { headers } = request;
    const url = new URL(request.url);
    const site = headers.get('sec-fetch-site');
    // Next normalizes 127.0.0.1 in request.url to localhost. Host preserves the browser's origin.
    const origin = url.protocol + '//' + (headers.get('host') ?? url.host);
    if (origin !== headers.get('origin') || (site && site !== 'same-origin') ||
      (isProduction() && origin !== SITE_ORIGIN)) return reply(403);
    if (url.search) return reply(400);
    if (headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return reply(415);
    if (Number(headers.get('content-length')) > limit) return reply(413);

    const now = Math.floor(Date.now() / 60_000);
    if (minute !== now) {
      attempts.clear();
      minute = now;
    }
    const address = clientAddress(headers);
    const used = attempts.get(address) ?? 0;
    if (used >= 5 || (!used && attempts.size >= 1000)) return reply(429);
    attempts.set(address, used + 1);

    const signup = await readBody(request);
    if (signup === 'oversize') return reply(413);
    if (!signup) return reply(400);
    try {
      const { error } = await getClient().from('creator_waitlist')
        .upsert(signup, { onConflict: 'email', ignoreDuplicates: true })
        .abortSignal(AbortSignal.timeout(5000));
      return reply(error ? 503 : 200);
    } catch {
      return reply(503);
    }
  };
}
