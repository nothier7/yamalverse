import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { fingerprint, publicRows, rowFingerprint } from '../cloudflare/page-revisions.mjs';
import { localizedPath, siteLanguages, languageTag } from '../src/app/lib/siteLanguages.ts';
import { SITE_ORIGIN } from '../src/app/lib/siteOrigin.ts';
import { withStandalone } from './precompute-charts.mjs';

// Only reports whose inputs are the public match archive and checked-in
// evidence. The homepage, news and time-sensitive data need independent clocks.
const reports = [
  '/matches', '/big-games', '/big-games/clutch', '/shooting', '/shooting/xg-xa',
  '/shooting/shot-map', '/shooting/goalkeepers', '/shooting/evolution', '/passing',
  '/passing/line-breaking', '/defense', '/playmaking', '/on-off', '/fouls-drawn',
  '/attacking-threat', '/pitch-maps', '/finishing', '/speed', '/chemistry/goal-combinations',
  '/yamal-vs-messi', '/yamal-vs-ronaldo', '/yamal-vs-messi-vs-ronaldo',
];
const bundled = ['/movement', '/chemistry'];

export function validatePage(path, html, locale) {
  if (!/^\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(path) ||
      !html.includes('<html lang="' + languageTag[locale] + '"') ||
      !html.includes('rel="canonical" href="' + SITE_ORIGIN + path + '"') ||
      !html.includes('property="og:image"') || !/<main\b/.test(html) || !/<h1\b/.test(html) ||
      !html.includes('</html>') || /<meta name="robots"[^>]*noindex|role="alert"|NEXT_HTTP_ERROR_FALLBACK/.test(html)) {
    throw new Error('Invalid static document: ' + path);
  }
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
  const manifest = {
    paths: {},
    revisions: { archive: await archiveVersion(settings, input) },
    headers: Object.fromEntries(security.headers.map(({ key, value }) => [key, value])),
  };

  async function save(path, locale, html, scope) {
    validatePage(path, html, locale);
    if (Object.hasOwn(manifest.paths, path)) throw new Error('Duplicate page: ' + path);
    const file = join(root, '.open-next/assets/_yv-pages', path + '.html.gz');
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, gzipSync(html));
    manifest.paths[path] = scope;
  }

  for (const row of rows) {
    if (!Number.isSafeInteger(row.id) || row.id <= 0) throw new Error('Bad match ID');
    manifest.revisions[row.id] = await rowFingerprint(row);
    await Promise.all(siteLanguages.map(async locale => {
      const path = localizedPath('/matches/' + row.id, locale);
      const html = await readFile(join(root, '.next/server/app', path + '.html'), 'utf8');
      await save(path, locale, html, String(row.id));
    }));
  }

  // Snapshot the actual server-rendered HTML, including hydration data and
  // localized metadata. No remote redirects or arbitrary build URLs.
  await withStandalone(settings, root, async port => {
    for (const page of [...bundled, ...reports]) {
      await Promise.all(siteLanguages.map(async locale => {
        const path = localizedPath(page, locale);
        if (!path) throw new Error('Missing translation: ' + page + ' ' + locale);
        const response = await fetch('http://127.0.0.1:' + port + path, {
          redirect: 'error', signal: AbortSignal.timeout(30000),
          headers: { accept: 'text/html', 'user-agent': 'Twitterbot/1.0' },
        });
        if (response.status !== 200 || response.headers.has('set-cookie') ||
            !response.headers.get('content-type')?.startsWith('text/html')) {
          throw new Error('Unable to prepare ' + path + ': HTTP ' + response.status);
        }
        await save(path, locale, await response.text(), bundled.includes(page) ? 'build' : 'archive');
      }));
    }
  });
  await archiveVersion(settings, input);
  await writeFile(join(root, '.open-next/pages.json'), JSON.stringify(manifest));
  return manifest;
}
