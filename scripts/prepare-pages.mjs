import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { archiveMarker, fingerprint, publicRows, rowFingerprint } from '../cloudflare/page-revisions.mjs';
import { localizedPath, siteLanguages, languageTag } from '../src/app/lib/siteLanguages.ts';
import { SITE_ORIGIN } from '../src/app/lib/siteOrigin.ts';
import { withStandalone } from './precompute-charts.mjs';
import { chartViews } from './chance-views.mjs';
import { preparePitchAssets, preparePitchPages } from './pitch-pages.mjs';
import { verifySchedule } from '../cloudflare/home.mjs';
import { homeCardTemplate } from '../cloudflare/home-card.mjs';
import { sharedInputs } from './shared-inputs.mjs';
import { linkKey, supportedLink } from '../cloudflare/pages.mjs';
import { previewDocument } from '../cloudflare/shared.mjs';
import { studioTemplate } from '../cloudflare/preview-document.mjs';

// The home pages below have an additional check for fixtures and news.
const reports = [
  '/matches', '/teammates', '/big-games', '/big-games/clutch', '/shooting', '/shooting/xg-xa',
  '/shooting/shot-map', '/shooting/goalkeepers', '/shooting/evolution', '/passing',
  '/passing/line-breaking', '/defense', '/playmaking', '/chance-creation', '/on-off', '/fouls-drawn',
  '/attacking-threat', '/pitch-maps', '/finishing', '/speed', '/chemistry/goal-combinations',
  '/yamal-vs-messi', '/yamal-vs-ronaldo', '/yamal-vs-messi-vs-ronaldo',
];
const bundled = ['/movement', '/chemistry'];
const filters = ['view=ranked', 'view=ranked&top=10', 'view=ranked&top=15', 'view=ranked&top=20',
  'top=15', 'top=20', 'view=knockout', 'round=finals&view=knockout'];

// A manifest hit is the whole allowlist check for a prepared search. Never
// let a malformed or ambiguous selection become a trusted lookup key.
export function preparedSearchKey(url) {
  if (!supportedLink(url, 'big-games')) throw Error('Invalid Big Games search: ' + url.pathname);
  return linkKey(url);
}

export function validatePage(path, html, locale) {
  if (path === '/studio' && (locale !== 'en' || !/<main\b[^>]* data-yv-studio="public"/.test(html))) {
    throw new Error('Studio build must contain only the public editor');
  }
  if ((path !== '/' && !/^\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(path)) ||
      !html.includes('<html lang="' + languageTag[locale] + '"') ||
      !html.includes('rel="canonical" href="' + SITE_ORIGIN + (path === '/' ? '' : path) + '"') ||
      !html.includes('property="og:image"') || !/<main\b/.test(html) || !/<h1\b/.test(html) ||
      !html.includes('</html>') || /<meta name="robots"[^>]*noindex|role="alert"|NEXT_HTTP_ERROR_FALLBACK/.test(html)) {
    throw new Error('Invalid static document: ' + path);
  }
}

export function registerVariant(variants, path, locale, filter, html) {
  const view = chartViews.find(v => v.query === filter && localizedPath('/' + v.page, locale) === path);
  let stem;
  if (view) {
    const image = SITE_ORIGIN + view.chart(locale).replaceAll('&', '&amp;') + '&amp;v=';
    const url = SITE_ORIGIN + path + '?' + filter.replaceAll('&', '&amp;');
    if (!html.includes(view.marker) || !html.includes('property="og:url" content="' + url + '"') ||
        !html.includes('property="og:image" content="' + image) || !html.includes('name="twitter:image" content="' + image)) {
      throw Error('Mismatched chart document: ' + path + '?' + filter);
    }
    stem = path + view.stem;
  } else {
    if (!filters.includes(filter) || path !== localizedPath('/big-games', locale)) {
      throw Error('Unknown document variant: ' + path + '?' + filter);
    }
    stem = path + '/variant-' + filters.indexOf(filter);
  }
  for (const query of [filter, filter.split('&').reverse().join('&')]) {
    variants[path + '?' + query] = stem;
  }
  return stem;
}

async function archiveVersion(settings, expected) {
  const bytes = await (await publicRows(settings)).arrayBuffer();
  if (JSON.stringify(JSON.parse(new TextDecoder().decode(bytes))) !== expected) {
    throw new Error('Public matches changed during generation. Rebuild from a fresh snapshot.');
  }
  return fingerprint(bytes);
}

export async function preparePages(settings, root = process.cwd()) {
  const input = await readFile(join(root, '.next/cache/match-details.json'), 'utf8');
  const rows = JSON.parse(input);
  const routing = JSON.parse(await readFile(join(root, '.next/routes-manifest.json'), 'utf8'));
  const security = routing.headers.find(rule => rule.source === '/:path*');
  if (!security?.headers.length || !rows.length) throw new Error('Missing security headers or public snapshot');
  const marker = await archiveMarker(settings);
  if (!marker) console.warn('Archive revision unavailable; using full archive verification.');
  const manifest = {
    archiveMarker: marker,
    shared: sharedInputs(rows),
    posters: {}, selections: {}, teammatePages: {},
    teammates: siteLanguages.map(locale => localizedPath('/teammates', locale)),
    chances: siteLanguages.map(locale => localizedPath('/chance-creation', locale)),
    paths: {}, flight: {}, variants: {}, homes: {}, shells: {},
    latest: rows.map(row => row.date).sort().at(-1),
    cards: JSON.parse(await readFile(join(root, '.next/cache/card-archive.json'), 'utf8')),
    revisions: { archive: await archiveVersion(settings, input) },
    headers: Object.fromEntries(security.headers.map(({ key, value }) => [key, value])),
  };

  const posters = JSON.parse(await readFile(join(root, '.open-next/posters.json'), 'utf8'));
  for (const [path, name] of Object.entries(posters)) {
    manifest.posters[linkKey(new URL(path, SITE_ORIGIN))] = name;
  }
  async function save(path, locale, html, scope, filter) {
    validatePage(path, html, locale);
    let stem = path === '/' ? '/index' : path;
    if (filter === '__yv_shell=1') {
      const kind = path === '/studio' ? 'studio' : 'big-games';
      if (!html.includes('data-yv-shell="' + kind + '"') || html.includes('id="race-preview"')) {
        throw new Error('Invalid shared link shell: ' + path);
      }
      stem += '/shared';
      manifest.shells[path] = kind;
      if (kind === 'studio') {
        manifest.studio = studioTemplate(html);
        return;
      }
      if (kind === 'big-games') {
        for (const image of Object.keys(posters)) {
          if (!image.startsWith('/big-games-preview?')) continue;
          const params = new URL(image, SITE_ORIGIN).searchParams;
          if (params.get('locale') !== locale || !params.has('q')) continue;
          params.delete('locale');
          const url = new URL(path + '?' + params, SITE_ORIGIN);
          const document = previewDocument(html, kind, url, manifest.shared);
          if (!document?.includes('property="og:image" content="' + SITE_ORIGIN + image.replaceAll('&', '&amp;') + '"')) {
            throw Error('Incorrect shared report metadata: ' + image);
          }
          const target = path + '/search-' + await fingerprint(new TextEncoder().encode(image));
          manifest.selections[preparedSearchKey(url)] = target;
          await writeFile(join(root, '.open-next/assets/_yv-pages', target + '.html.gz'), gzipSync(document));
        }
      }
    } else if (filter) {
      stem = registerVariant(manifest.variants, path, locale, filter, html);
    } else {
      if (Object.hasOwn(manifest.paths, path)) throw new Error('Duplicate page: ' + path);
      manifest.paths[path] = scope;
    }
    const file = join(root, '.open-next/assets/_yv-pages', stem + '.html.gz');
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, gzipSync(html));
  }

  async function prerendered(path, locale, scope) {
    const stem = path === '/' ? '/index' : path;
    const base = join(root, '.next/server/app', stem);
    const [html, payload, meta] = await Promise.all([
      readFile(base + '.html', 'utf8'), readFile(base + '.rsc'), readFile(base + '.meta', 'utf8'),
    ]);
    const { headers } = JSON.parse(meta);
    if (headers?.['x-nextjs-prerender'] !== '1' || !payload.length || !payload.includes('0:{"') ||
        /<!doctype html>/i.test(payload.toString())) throw new Error('Invalid Flight payload: ' + path);
    if (scope === 'archive') {
      const revision = html.match(/data-yv-home="([a-f0-9]{64})"/)?.[1];
      if (!revision) throw new Error('Incomplete home snapshot: ' + path);
      manifest.homes[path] = revision;
      if (path === '/') manifest.homeCard = homeCardTemplate(html, payload.toString());
    }
    await save(path, locale, html, scope);
    manifest.flight[path] = { 'x-nextjs-prerender': '1', 'x-nextjs-stale-time': '300' };
    await writeFile(join(root, '.open-next/assets/_yv-pages', stem + '.rsc.gz'), gzipSync(payload));
  }
  await Promise.all(siteLanguages.map(locale => prerendered(localizedPath('/', locale), locale, 'archive')));

  for (const row of rows) {
    if (!Number.isSafeInteger(row.id) || row.id <= 0) throw new Error('Bad match ID');
    manifest.revisions[row.id] = await rowFingerprint(row);
    await Promise.all(siteLanguages.map(async locale => {
      const path = localizedPath('/matches/' + row.id, locale);
      await prerendered(path, locale, String(row.id));
    }));
  }

  // The build server verifies these against each other. Keep them out of
  // static assets; rendering every comparison must not re-read Supabase.
  const isolated = join(root, '.next/standalone/.next/cache');
  await mkdir(isolated, { recursive: true });
  const pitch = await preparePitchAssets(root, isolated);
  manifest.pitchDigest = pitch.digest;
  await Promise.all(['match-details.json', 'card-archive.json'].map(name =>
    copyFile(join(root, '.next/cache', name), join(isolated, name))));

  // Snapshot the actual server-rendered HTML, including hydration data and
  // localized metadata. No remote redirects or arbitrary build URLs.
  await withStandalone(settings, root, async port => {
    async function render(route) {
      const response = await fetch('http://127.0.0.1:' + port + route, {
        redirect: 'error', signal: AbortSignal.timeout(30000),
        headers: { accept: 'text/html', 'user-agent': 'Twitterbot/1.0' },
      });
      if (response.status !== 200 || response.headers.has('set-cookie') ||
          !response.headers.get('content-type')?.startsWith('text/html')) {
        throw new Error('Unable to prepare ' + route + ': HTTP ' + response.status);
      }
      return response.text();
    }
    for (const target of [...bundled, ...reports, '/studio', ...filters.map(q => '/big-games?' + q),
      ...chartViews.map(({ page, query }) => '/' + page + '?' + query),
      '/studio?__yv_shell=1', '/big-games?__yv_shell=1']) {
      const [page, filter] = target.split('?');
      const languages = page === '/studio' ? ['en'] : siteLanguages;
      await Promise.all(languages.map(async locale => {
        const path = localizedPath(page, locale);
        if (!path) throw new Error('Missing translation: ' + page + ' ' + locale);
        await save(path, locale, await render(path + (filter ? '?' + filter : '')),
          bundled.includes(page) ? 'build' : 'archive', filter);
      }));
    }
    await preparePitchPages({ root, pitch, manifest, render, validatePage });
    // Every archived teammate graphic has a real matching Next document,
    // including the selected table, translated social tags and React state.
    const images = Object.keys(posters).filter(path => path.startsWith('/teammates-preview?'));
    if (!images.length) throw Error('No teammate graphics');
    await Promise.all(siteLanguages.map(locale =>
      mkdir(join(root, '.open-next/assets/_yv-pages', localizedPath('/teammates', locale)), { recursive: true })));
    for (let i = 0; i < images.length; i += 5) {
      await Promise.all(images.slice(i, i + 5).map(async image => {
        const params = new URL(image, SITE_ORIGIN).searchParams;
        const locale = params.get('locale');
        if (!siteLanguages.includes(locale)) throw Error('Unknown teammate language');
        params.delete('locale');
        const path = localizedPath('/teammates', locale);
        const url = new URL(path + '?' + params, SITE_ORIGIN);
        const html = await render(path + url.search);
        validatePage(path, html, locale);
        const selected = 'data-yv-teammate="' + params.toString().replaceAll('&', '&amp;') + '"';
        const preview = 'content="' + SITE_ORIGIN + image.replaceAll('&', '&amp;') + '"';
        const key = linkKey(url);
        if (!html.includes(selected) || !html.includes('property="og:image" ' + preview) ||
            !html.includes('name="twitter:image" ' + preview) || manifest.teammatePages[key]) {
          throw Error('Mismatched teammate document: ' + key);
        }
        const target = path + '/partner-' + await fingerprint(new TextEncoder().encode(key));
        manifest.teammatePages[key] = target;
        await writeFile(join(root, '.open-next/assets/_yv-pages', target + '.html.gz'), gzipSync(html));
      }));
    }
    console.log(images.length, 'teammate comparisons verified');
  });
  manifest.schedule = await verifySchedule().then(result => result.snapshot, () => {
    console.warn('No build-time fixture digest; the Worker will verify live schedules.');
    return null;
  });
  await archiveVersion(settings, input);
  if (marker && await archiveMarker(settings) !== marker) {
    throw new Error('Match revision changed during generation. Rebuild from a fresh snapshot.');
  }
  await writeFile(join(root, '.open-next/pages.json'), JSON.stringify(manifest));
  return manifest;
}
