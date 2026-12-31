import { archiveMarker, liveRevision } from './page-revisions.mjs';
import { currentHome, homeChecks } from './home.mjs';
import { insertHomeCard } from './home-card.mjs';
import { pitchDeadline } from './pitch-revision.mjs';

// Only anonymous document navigations can take this path. Flight has a
// separate allowlist, with its own files, MIME type and cache policy.
const privateHeaders = ['authorization', 'cookie', 'range', 'rsc', 'next-router-prefetch',
  'next-router-state-tree', 'next-router-segment-prefetch', 'next-url', 'next-action', 'x-middleware-prefetch'];

export function anonymousPage(request) {
  return (request.method === 'GET' || request.method === 'HEAD') &&
    !privateHeaders.some(name => request.headers.has(name)) &&
    !request.headers.get('accept')?.includes('text/x-component');
}

const lifetime = 300_000;
const season = /^\d{4}\/\d{2}$/;
const team = /^(?:all|club|international)$/;
const fields = {
  teammates: { team, partner: /^[1-9]\d{0,9}$/, view: /^pitch$/, period: /^\d{4}(?:\/\d{2})?$/,
    competition: /^(?:laliga|ucl|copa|supercup|worldcup|euro|nations|wcq|euroq|friendly)$/ },
  studio: {
    team, rival: /^(?:messi|ronaldo|both)$/, mode: /^(?:age|games)$/, stat: /^(?:ga|goals|assists)$/,
    at: /^[1-9]\d{0,5}$/, locale: /^(?:en|es|ca|fr|pt)$/,
  },
  'big-games': {
    team, season, against: season, sample: /^(?:all|equal)$/, page: /^[1-9]\d{0,3}$/,
    period: /^(?:season:\d{4}\/\d{2}|year:\d{4})$/, top: /^(?:10|15|20)$/,
    q: /^[^\p{C}]{1,80}$/u, view: /^(?:all|ranked|knockout)$/,
    round: /^(?:finals|(?:quarter|semi)-finals(?:-onward)?)$/,
  },
};

export function supportedLink(url, kind) {
  if (!Object.hasOwn(fields, kind) || url.search.length > 1024) return false;
  const params = url.searchParams;
  for (const [key, value] of params) {
    if (!Object.hasOwn(fields[kind], key) || !fields[kind][key].test(value) ||
        value.trim() !== value || params.getAll(key).length !== 1) return false;
  }
  return params.size > 0;
}

export function linkKey(url) {
  const params = new URLSearchParams(url.searchParams);
  params.sort();
  return url.pathname + '?' + params;
}

// The explorer and crawlers order fields differently. A permutation of the
// exact encoded pairs is safe; no field is stripped or deduplicated. Only
// alternate encodings need a full URLSearchParams round trip.
export function preparedLink(index, url) {
  if (!index || url.search.length > 1024) return;
  const { pathname, search } = url;
  const direct = index[pathname + search];
  if (direct) return direct;
  const sorted = index[pathname + '?' + search.slice(1).split('&').sort().join('&')];
  return sorted ?? index[linkKey(url)];
}

// Compact report links, full editor links and reordered form parameters
// may omit exactly the defaults recorded by this build. Never drop pins,
// unknown fields, or repeats (even a duplicate of a default).
export function pitchKey(url, defaults) {
  if (url.search.length > 1024) return;
  const params = new URLSearchParams();
  const seen = new Set();
  for (const [key, value] of url.searchParams) {
    if (seen.has(key)) return;
    seen.add(key);
    if (defaults[key] === value || (url.pathname === '/studio' && key === 'locale' && value === 'en')) continue;
    params.set(key, value);
  }
  params.sort();
  return url.pathname + '?' + params;
}

// The build verifies every match against the same ordered archive. Keep one
// verdict per loaded manifest, never a Request, Promise or database response.
const archiveChecks = new WeakMap();

function checkedAt(timestamp, now) {
  const at = timestamp ? Number(timestamp) : NaN;
  return Number.isSafeInteger(at) && at >= 0 && at <= now && now < at + lifetime ? at : -1;
}

async function checkRevision(scope, manifest, settings, request, recordCheck, env) {
  if (scope !== 'archive') return liveRevision(settings, Number(scope), request);
  if (manifest.archiveMarker) {
    const current = await archiveMarker(settings, request).catch(() => null);
    if (current === manifest.archiveMarker) {
      recordCheck?.('marker');
      return manifest.revisions.archive;
    }
    // The production reader verifies a changed revision against D1. Bypass
    // this build even for a no-op update instead of downloading the full
    // archive at every edge until the next deploy. Never cache a new proof.
    if (current && env?.YV_ENVIRONMENT === 'production' && env.YV_PUBLIC_DB) return 'marker-changed';
  }
  recordCheck?.('full');
  return liveRevision(settings, null, request);
}

export async function current({ scope, manifest, settings, env, cache, cacheKey, cachePrefix, ctx, request, now = Date.now, recordCheck, homeProof }) {
  if (scope === 'build') return true;
  if (!manifest.revisions[scope]) return false;
  const release = cachePrefix ? cachePrefix + '/revision' : cacheKey('/revision').url;
  const started = now();
  const previous = archiveChecks.get(manifest);
  const archive = previous?.release === release ? previous : null;
  if (archive && started >= archive.checked && started < archive.checked + lifetime) {
    if (archive.matches) {
      if (homeProof) homeProof.verified = archive.checked;
      return true;
    }
    if (homeProof) return false;
  }

  // Cache reads never restart the clock. A changed archive requires fresh
  // confirmation of individual rows, even if an older row digest is cached.
  // The matching home digest can carry its original archive check. Do not
  // read or write a second cache entry just to verify a 53-byte marker.
  const key = homeProof ? null : cacheKey('/revision/' + scope);
  const [cached, shared] = key && scope !== 'archive'
    ? await Promise.all([cache.match(key), cache.match(cacheKey('/revision/archive'))])
    : [key && await cache.match(key), null];
  const checked = checkedAt(homeProof ? homeProof.timestamp : cached?.headers.get('x-yv-checked'), started);
  const sharedAt = checkedAt(shared?.headers.get('x-yv-checked'), started);
  const localAt = archive?.checked ?? -1;
  // Another isolate's archive can prove an older row, never a newer one.
  // On a mismatch or a tie, recheck the row instead of renewing either proof.
  const covered = sharedAt > localAt && sharedAt > checked && await shared.text() === manifest.revisions.archive;
  const fresh = covered || (checked >= 0 && (checked > Math.max(localAt, sharedAt) ||
    (scope === 'archive' && checked === localAt)));
  const actual = !fresh ? await checkRevision(scope, manifest, settings, request, recordCheck, env)
    : covered || homeProof ? manifest.revisions[scope] : await cached.text();
  const verified = covered ? sharedAt : fresh ? checked : started;
  // An older fetch completing late must not undo a newer archive verdict.
  const latest = archiveChecks.get(manifest);
  const finished = now();
  if (finished >= verified + lifetime) return false;
  if (latest?.release === release && latest !== previous && latest.checked >= verified) {
    // Another cold request finished first. Its verified archive also covers
    // this request's row. Never overwrite that verdict with our older fetch.
    if (homeProof) homeProof.verified = latest.checked;
    return latest.matches && finished >= latest.checked && finished < latest.checked + lifetime;
  }
  const matches = actual === manifest.revisions[scope];
  if (homeProof && matches) homeProof.verified = verified;
  // Publish mismatches to the existing archive key so other pages also
  // bypass their snapshot if a correction was detected on the homepage.
  if (!fresh && (!homeProof || !matches)) {
    ctx.waitUntil(cache.put(key ?? cacheKey('/revision/' + scope), new Response(actual, { headers: {
      'Cache-Control': 'public, max-age=300', 'X-YV-Checked': String(verified),
    } })).catch(() => console.warn('Page revision cache write failed')));
    if (!matches && scope === 'archive' && manifest.archiveMarker) {
      ctx.waitUntil(Promise.all(homeChecks.map(path => cache.delete(cacheKey(path))))
        .catch(() => console.warn('Homepage proof invalidation failed')));
    }
  }
  if (scope === 'archive') archiveChecks.set(manifest, { release, checked: verified, matches });
  return matches;
}

// Next emits a full Flight payload for these prerendered routes. Segment
// prefetches and requests with real search parameters need different bytes.
export function navigation(client, url) {
  const h = client.headers;
  return client.method === 'GET' && h.get('rsc') === '1' &&
    /^\?_rsc(?:=[\w-]{0,64})?$/.test(url.search) &&
    !['cookie', 'authorization', 'range', 'next-action', 'next-router-segment-prefetch',
      'x-middleware-prefetch', 'next-router-prefetch'].some(name => h.has(name));
}

export async function builtPage({ url, manifest, settings, env, cache, cacheKey, cachePrefix, ctx, client, request, now = Date.now, requireLiveSchedule }) {
  const flight = navigation(client, url);
  const path = url.pathname;
  const kind = manifest.shells?.[path];
  const teammatePage = manifest.teammates?.includes(path);
  const pitch = manifest.pitch?.paths.includes(path) ? manifest.pitch : null;
  const attributed = url.search.length <= 1024 && (url.search.includes('utm_') || url.search.includes('%')) &&
    (kind || pitch || teammatePage || manifest.chances?.includes(path) || url.searchParams.get('view') === 'map') &&
    !(path === '/studio' && url.searchParams.has('graphic')) &&
    url.searchParams.get('utm_source') === 'statcard' && url.searchParams.getAll('utm_source').length === 1 &&
    url.searchParams.get('utm_medium') === 'share' && url.searchParams.getAll('utm_medium').length === 1;
  if (attributed) {
    // Ignore only the pair emitted by shareUrl, without redirecting or
    // stripping attribution from the address seen by browser analytics.
    url = new URL(url);
    url.searchParams.delete('utm_source');
    url.searchParams.delete('utm_medium');
  }
  const variant = !flight && url.search ? manifest.variants?.[path + url.search] ??
    (pitch && (pitch.pages[path + url.search] ?? pitch.pages[pitchKey(url, pitch.defaults)])) : null;
  const custom = !flight && url.search && !variant;
  // Prepared Big Games searches have already passed supportedLink at build
  // time. Only unregistered searches need field validation and a live index.
  const prepared = custom && kind && preparedLink(manifest.selections, url);
  const shared = custom && manifest.shared && ((kind === 'big-games' && prepared) || supportedLink(url, kind));
  // A filtered document must actually render the requested partner, even
  // without JS. Unknown selections go through Next, never the default XI.
  const teammates = custom && teammatePage && supportedLink(url, 'teammates') &&
    manifest.teammatePages?.[linkKey(url)];
  if (flight ? !Object.hasOwn(manifest.flight ?? {}, path) : custom && !shared && !teammates) return null;
  const scope = manifest.paths[path];
  if (!scope) return null;
  try {
    const options = { manifest, settings, env, cache, cacheKey, cachePrefix, ctx, request, now, requireLiveSchedule };
    const comparison = path === '/studio' ? url.searchParams.get('graphic') === 'top-right'
      : pitch !== null || path.endsWith('/top-right-lamine');
    const staging = env.YV_ENVIRONMENT === 'staging';
    let pitchCheck;
    let deadline = Infinity;
    if (comparison && (staging || env.YV_ENVIRONMENT === 'production')) {
      // Measure the real anonymous revision lookup, not a second profile
      // request. Only a successful cache hit can skip the public fetch.
      if (staging) pitchCheck = 'cache';
      deadline = await pitchDeadline(staging ? { ...options, request: (...args) => {
        pitchCheck = 'live';
        return (request ?? fetch)(...args);
      } } : options);
    }
    if (!deadline) return null;
    const measure = path === '/' && staging;
    let verification, scheduleCheck;
    if (measure) {
      options.recordHome = value => { verification = value; };
      options.recordSchedule = value => { scheduleCheck = value; };
    }
    let check = 'cache';
    const recordCheck = measure ? value => { check = value; } : undefined;
    if (manifest.homes?.[path] && scope === 'archive' && manifest.archiveMarker) {
      const archive = homeProof => current({ scope, ...options, recordCheck, homeProof });
      if (!await currentHome(path, options, archive)) return null;
      // A newer correction may have completed during the schedule reads.
      const latest = archiveChecks.get(manifest);
      if (!latest?.matches || latest.checked + lifetime <= now()) return null;
    } else {
      const archive = current({ scope, ...options, recordCheck });
      if (manifest.homes?.[path]) {
        const [fresh, home] = await Promise.all([archive, currentHome(path, options)]);
        if (!fresh || !home) return null;
      } else if (!await archive) return null;
    }
    const stem = shared ? prepared || path + '/shared' : teammates || variant || (path === '/' ? '/index' : path);
    const file = new URL('/_yv-pages' + stem + (flight ? '.rsc.gz' : '.html.gz'), url);
    const studio = shared && kind === 'studio' && manifest.studio;
    const asset = options.homeCard || studio ? null : await env.ASSETS.fetch(new Request(file, { method: client.method }));
    deadline = options.homeUntil ?? deadline;
    if (deadline !== Infinity && now() >= deadline) {
      await asset?.body?.cancel();
      return null;
    }
    if (asset && (asset.status !== 200 || !/^application\/(?:x-)?gzip\b/.test(asset.headers.get('content-type')))) return null;
    const headers = new Headers(manifest.headers);
    if (pitchCheck) headers.set('x-yv-pitch-check', pitchCheck);
    if (measure) headers.set('x-yv-archive-check', check);
    if (verification) headers.set('x-yv-home-check', verification);
    if (scheduleCheck) headers.set('x-yv-schedule-check', scheduleCheck);
    headers.set('content-type', flight ? 'text/x-component' : 'text/html; charset=utf-8');
    const privateVariant = variant && (path === '/studio' || url.search.includes('utm_source='));
    headers.set('cache-control', flight || custom || attributed || privateVariant
      ? 'private, no-store' : 'public, max-age=0, must-revalidate');
    headers.set('vary', 'Accept-Encoding, RSC, Next-Router-State-Tree, Next-Router-Prefetch, Next-Router-Segment-Prefetch, Next-Url, Cookie, Authorization');
    if (shared) {
      headers.set('x-yv-shell', kind);
      headers.set('x-yv-result', prepared ? 'prepared' : 'indexed');
    }
    if (teammates) headers.set('x-yv-result', 'prepared');
    if (flight) {
      headers.set('x-yv-navigation', 'prebuilt');
      for (const [key, value] of Object.entries(manifest.flight[path])) headers.set(key, value);
    } else headers.set('x-yv-page', 'prebuilt');
    if (options.homeCard) {
      const document = client.method === 'HEAD' ? null : insertHomeCard(manifest.homeCard, options.homeCard, flight);
      return now() < deadline ? new Response(document, { headers }) : null;
    }
    if (studio) {
      if (client.method === 'HEAD') return new Response(null, { headers });
      const { previewDocument } = await import('./preview-document.mjs');
      const prefix = previewDocument(studio.prefix, kind, url, manifest.shared);
      return prefix ? new Response(prefix + studio.suffix, { headers }) : null;
    }
    if (shared && !prepared && client.method !== 'HEAD') {
      // Studio does not need the Big Games report or its localized copy.
      const { indexedDocument } = kind === 'studio'
        ? await import('./preview-document.mjs')
        : await import('./shared.mjs');
      const result = indexedDocument(await asset.arrayBuffer(), kind, url, manifest.shared);
      return result ? new Response(result, { headers }) : null;
    }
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
