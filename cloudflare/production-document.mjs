const origin = 'https://www.yamalverse.com/';

// Only the canonical site's HTML gets our manual analytics snippet. Do not
// let the CDN inject a different site ID ahead of the hydrated app.
export function productionDocument(request, page, build, siteId) {
  if (!request.url.startsWith(origin) || !['GET', 'HEAD'].includes(request.method) ||
      page.status !== 200 || !/^text\/html\b/i.test(page.headers.get('content-type') ?? '')) return page;
  const probe = request.url === origin && request.headers.get('x-yv-check') === 'release';
  if (!probe && !siteId) return page;
  const headers = new Headers(page.headers);
  if (probe) {
    headers.set('x-yv-build', build);
    headers.set('cache-control', 'private, no-store');
  }
  const prebuilt = headers.get('x-yv-page') === 'prebuilt' && headers.get('content-encoding') === 'gzip';
  let body = page.body;
  if (siteId) {
    headers.append('cache-control', 'no-transform');
    // no-transform also turns off edge transcoding. Use the visitor's
    // original encodings, not Cloudflare's normalized origin request.
    const accepts = request.cf?.clientAcceptEncoding ?? request.headers.get('accept-encoding') ?? '';
    const gzip = accepts.split(',').some(value =>
      /^gzip(?:\s*;\s*q=(?:1(?:\.0+)?|0\.\d*[1-9]\d*))?$/i.test(value.trim()));
    if (prebuilt && !gzip) {
      body = body?.pipeThrough(new DecompressionStream('gzip'));
      headers.delete('content-encoding');
      headers.delete('content-length');
    } else if (gzip && !headers.has('content-encoding')) {
      headers.set('content-encoding', 'gzip');
      headers.delete('content-length');
    }
    if (!/\baccept-encoding\b/i.test(headers.get('vary') ?? '')) headers.append('vary', 'Accept-Encoding');
  }
  return new Response(body, { headers, status: page.status, encodeBody: prebuilt ? 'manual' : 'automatic' });
}
