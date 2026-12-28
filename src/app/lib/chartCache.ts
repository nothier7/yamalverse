import { createHash } from 'node:crypto';

// Bump the template revision for visual-only poster changes. Report corrections,
// including changes to past fixtures, invalidate URLs without a deployment.
export function chartVersion(report: object) {
  return createHash('sha256').update('chart-v1:').update(JSON.stringify(report)).digest('hex').slice(0, 16);
}

export function versionedChart(href: string, report: object) {
  return href + '&v=' + chartVersion(report);
}

// Validate the extra parameter separately, leaving each chart's filter parser
// responsible for the same query it accepted before versioning.
export function chartRequest(request: Request) {
  const url = new URL(request.url);
  if (url.search.length > 512) return null;
  const versions = url.searchParams.getAll('v');
  if (versions.length) {
    if (versions.length !== 1 || !/^[a-f0-9]{16}$/.test(versions[0])) return null;
    url.searchParams.delete('v');
  }
  return url;
}

export function unavailable(status: 400 | 404 | 503) {
  return new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
}

type Chart = { href: string; report: object; render: () => Promise<ArrayBuffer> };

// Coalesce only overlapping renders of an already validated public report.
// No responses or failures outlive the render, even on a warm instance.
const rendering = new Map<string, Promise<ArrayBuffer>>();

export async function chartResponse(request: Request, { href, report, render }: Chart) {
  const url = new URL(request.url);
  const canonical = versionedChart(href, report);
  if (url.pathname + url.search !== canonical) {
    // Only the exact old URL gets a short redirect cache. Never store arbitrary
    // versions, alternate encodings or permutations under separate cache keys.
    const legacy = url.pathname + url.search === href;
    return new Response(null, { status: 307, headers: {
      Location: canonical,
      'Cache-Control': legacy ? 'public, max-age=60, s-maxage=300' : 'no-store',
    } });
  }

  try {
    const headers = new Headers({
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=86400, s-maxage=2592000, stale-while-revalidate=86400',
    });
    if (url.searchParams.get('format') === 'square') headers.set('X-Robots-Tag', 'noindex');
    if (request.method === 'HEAD') return new Response(null, { headers });
    // Workerd isolates cannot share request-scoped I/O.
    if (process.env.NEXT_PUBLIC_HOSTING_PLATFORM === 'cloudflare') return new Response(await render(), { headers });
    let png = rendering.get(canonical);
    if (!png) {
      png = render().finally(() => rendering.delete(canonical));
      rendering.set(canonical, png);
    }
    return new Response(await png, { headers });
  } catch {
    return unavailable(503);
  }
}
