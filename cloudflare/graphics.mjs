import { anonymousPage, current, linkKey } from './pages.mjs';

// Only exact shorthand URLs emitted by this build may redirect. Never strip
// query parameters from an arbitrary request (especially a Studio design).
const aliases = new WeakMap();
function chartTarget(charts, path) {
  let index = aliases.get(charts);
  if (!index) {
    index = new Map();
    for (const key of Object.keys(charts)) {
      const match = /^((?:\/[a-z0-9-]+)+\/chart\?[^#]+)&v=[a-f0-9]{16}$/.exec(key);
      if (match) index.set(match[1], key);
    }
    aliases.set(charts, index);
  }
  return index.get(path);
}

async function png({ client, env, url }, asset, preview) {
  const file = await env.ASSETS.fetch(new Request(new URL(asset, url), { method: client.method }));
  if (file.status !== 200 || file.headers.get('content-type') !== 'image/png' || file.headers.has('set-cookie')) {
    await file.body?.cancel();
    return null;
  }
  const headers = new Headers(file.headers);
  // In particular, do not transfer the archive's immutable policy onto a
  // match preview URL whose contents may change after a correction.
  headers.set('Cache-Control', preview
    ? 'public, max-age=60, s-maxage=300, stale-while-revalidate=60'
    : 'public, max-age=86400, s-maxage=2592000, stale-while-revalidate=86400');
  headers.set('X-YV-Graphic', 'prebuilt');
  headers.set('X-Content-Type-Options', 'nosniff');
  if (url.searchParams.get('format') === 'square') headers.set('X-Robots-Tag', 'noindex');
  return new Response(file.body, { headers });
}

export async function builtGraphic(options) {
  const { client, url, charts, manifest } = options;
  if (client.method !== 'GET' && client.method !== 'HEAD') return null;
  const path = url.pathname + url.search;
  try {
    // A URL containing its own exact build fingerprint is already immutable.
    if (Object.hasOwn(charts, path)) return await png(options, charts[path], false);
    if (!manifest || !anonymousPage(client)) return null;
    if ((url.pathname === '/big-games-preview' || url.pathname === '/teammates-preview') && url.search.length <= 1024) {
      const image = manifest.posters?.[linkKey(url)];
      if (!image || !await current({ ...options, scope: 'archive' })) return null;
      return await png(options, '/_yv-pages/posters/' + image, true);
    }

    const card = /^\/cards\/match\/([1-9]\d{0,9})\/((?:en|es|fr|pt|ca)-preview\.png)$/.exec(path);
    if (card) {
      const [, id, filename] = card;
      const version = manifest.cards?.[id];
      if (Number(id) > 2147483647 || !/^[a-f0-9]{16}$/.test(version) || !manifest.revisions[id] ||
          !await current({ ...options, scope: id })) return null;
      return await png(options, '/card-archive/' + id + '/' + version + '/' + filename, true);
    }

    const canonical = chartTarget(charts, path);
    if (!canonical) return null;
    const report = url.pathname === '/fouls-drawn/map/chart' ? '/fouls-drawn' : url.pathname.slice(0, -'/chart'.length);
    const scope = manifest.paths[report];
    if ((scope !== 'build' && scope !== 'archive') || !await current({ ...options, scope })) return null;
    return new Response(null, { status: 307, headers: {
      Location: canonical, 'Cache-Control': 'public, max-age=60, s-maxage=300', 'X-YV-Graphic': 'prebuilt',
    } });
  } catch {
    // A failed revision check or missing asset must not pin an obsolete image.
    return null;
  }
}
