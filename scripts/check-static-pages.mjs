import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { bigGameExplorer } from '../src/app/lib/bigGameExplorer.ts';
import { bigGameSocial } from '../src/app/lib/bigGameSocial.ts';
import { teammatesArchive } from '../src/app/lib/teammatesArchive.ts';
import { teammateSelection, teammateSocial } from '../src/app/lib/teammateSelection.ts';
import { linkKey, supportedLink } from '../cloudflare/pages.mjs';
import { canonicalPath, languageTag, localizedPath, siteAlternates, siteLanguage,
  siteLanguages } from '../src/app/lib/siteLanguages.ts';
import { SITE_ORIGIN } from '../src/app/lib/siteOrigin.ts';
import { matchPreviewPath } from './verify-seo-images.mjs';
import { chartViews } from './chance-views.mjs';
import ratings from './backfills/sofascore-ratings-002.json' with { type: 'json' };

const loopback = 'http://127.0.0.1:8787';
const fixture = ratings.find(row => row.id === 158);
const detail = '/matches/' + fixture.id;
const samples = [...siteLanguages.flatMap(lang => [localizedPath(detail, lang), localizedPath('/fouls-drawn', lang)]),
  ...siteLanguages.map(lang => localizedPath('/chance-creation', lang)),
  '/matches', '/big-games', '/movement', '/passing'];

function tags(html, tag) {
  return Array.from(html.matchAll(new RegExp('<' + tag + '\\b[^>]*>', 'gi')), ([element]) =>
    Object.fromEntries(Array.from(element.matchAll(/([\w:-]+)="([^"]*)"/g),
      ([, key, value]) => [key.toLowerCase(), value.replaceAll('&amp;', '&')])));
}

function pageFacts(path, html) {
  const locale = siteLanguage(path);
  const lang = languageTag[locale];
  const source = canonicalPath(path);
  const links = tags(html, 'link');
  const meta = tags(html, 'meta');
  const field = name => meta.find(m => m.name === name || m.property === name)?.content;
  assert.equal(tags(html, 'html')[0]?.lang, lang, path + ' language');
  assert.deepEqual(links.filter(l => l.rel === 'canonical').map(l => l.href),
    [SITE_ORIGIN + path], path + ' canonical');
  assert.deepEqual(links.filter(l => l.rel === 'alternate' && l.hreflang).map(l => [l.hreflang, l.href]).sort(),
    Object.entries(siteAlternates(source, locale).languages).sort(), path + ' alternates');
  assert.doesNotMatch(field('robots') ?? '', /\bnoindex\b/i, path);
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
  const image = field('og:image');
  const description = field('description');
  assert.ok(title && description && image, path + ' missing metadata');
  assert.equal(field('twitter:image'), image, path + ' social image');
  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1];
  assert.ok(main && /<h1\b/.test(main), path + ' missing content');
  const id = source.match(/^\/matches\/(\d+)$/)?.[1];
  if (id) {
    matchPreviewPath(image, SITE_ORIGIN, id, lang);
    if (Number(id) === fixture.id) {
      // A stale origin and a stale snapshot could agree. Also check independent evidence.
      const header = main.match(/<header\b[^>]*>([\s\S]*?)<\/header>/)?.[1] ?? '';
      const scores = [...header.split('<section')[0].matchAll(/<span\b[^>]*>(\d+)<\/span>/g)];
      const rating = header.match(/(?:Player rating|Valoración|Note|Nota):\s*<\/span>\s*<span[^>]*>([\d.,]+)<\/span>/)?.[1];
      assert.equal(tags(header, 'time')[0]?.datetime, fixture.date, path + ' date');
      assert.ok(header.includes(fixture.opponent), path + ' opponent');
      assert.equal(scores.map(([, score]) => score).join('-'), fixture.score, path + ' score');
      assert.equal(Number(rating?.replace(',', '.')), fixture.rating, path + ' rating');
    }
  }
  // Ignore React identifiers, comments, mismatched chunk hashes and streamed scripts.
  const text = main.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '')
    .replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return { title, image, description, url: field('og:url'), text };
}

// Compare every prepared search with the ordinary explorer, deliberately
// discarding the Worker's search index. No extra network requests.
export async function checkPreparedLinks() {
  const { posters, selections, teammatePages, shared, variants } = JSON.parse(await readFile('.open-next/pages.json', 'utf8'));
  const charts = JSON.parse(await readFile('.open-next/charts.json', 'utf8'));
  for (const locale of siteLanguages) {
    for (const view of chartViews) {
      const path = localizedPath('/' + view.page, locale);
      const url = path + '?' + view.query;
      assert.equal(variants[url], path + view.stem, url);
      const bytes = await readFile('.open-next/assets/_yv-pages' + variants[url] + '.html.gz');
      const html = gunzipSync(bytes).toString();
      const facts = pageFacts(path, html);
      const image = facts.image.slice(SITE_ORIGIN.length);
      assert.ok(html.includes(view.marker), 'Wrong view: ' + url);
      assert.equal(facts.url, SITE_ORIGIN + url, url);
      assert.ok(charts[image] && image.startsWith(view.chart(locale) + '&v='), url);
      const download = view.square ? image.replace('&v=', '&format=square&v=') : image;
      assert.ok(charts[download] && tags(html, 'a').some(a => a.download && a.href === download), 'Wrong download: ' + url);
    }
  }
  const entries = shared.entries.map(({ match, rank, knockout }) => ({ match, rank, knockout }));
  const paths = Object.keys(selections);
  assert.ok(paths.length && new Set(Object.values(selections)).size === paths.length, 'Missing or colliding search pages');
  for (const path of paths) {
    const url = new URL(path, SITE_ORIGIN);
    const locale = siteLanguage(url.pathname);
    const social = bigGameSocial(bigGameExplorer(entries, url.searchParams, locale), locale);
    assert.ok(social && posters[linkKey(new URL(social.image.url, SITE_ORIGIN))], 'Unregistered poster: ' + path);
    const bytes = await readFile('.open-next/assets/_yv-pages' + selections[path] + '.html.gz');
    const meta = tags(gunzipSync(bytes).toString().split('</head>', 1)[0], 'meta');
    for (const [key, value] of Object.entries({
      'og:url': SITE_ORIGIN + social.url, 'og:description': social.summary, 'twitter:description': social.summary,
      'og:image': SITE_ORIGIN + social.image.url, 'twitter:image': SITE_ORIGIN + social.image.url,
    })) {
      assert.deepEqual(meta.filter(m => (m.name ?? m.property) === key).map(m => m.content), [value], path + ' ' + key);
    }
  }
  const partners = teammatesArchive(JSON.parse(await readFile('.next/cache/match-details.json', 'utf8')));
  const images = Object.keys(posters).filter(path => path.startsWith('/teammates-preview?'));
  assert.ok(images.length && Object.keys(teammatePages).length === images.length, 'Missing teammate pages');
  assert.equal(new Set(Object.values(teammatePages)).size, images.length, 'Colliding teammate pages');
  for (const [path, stem] of Object.entries(teammatePages)) {
    const url = new URL(path, SITE_ORIGIN);
    assert.ok(supportedLink(url, 'teammates'), 'Unreachable teammate document: ' + path);
    const selection = teammateSelection(partners, url.searchParams);
    assert.ok(selection, 'Invalid teammate: ' + path);
    const social = teammateSocial(siteLanguage(url.pathname), selection);
    const image = SITE_ORIGIN + social.image.url;
    assert.ok(posters[linkKey(new URL(image))], 'Unregistered teammate poster: ' + path);
    const bytes = await readFile('.open-next/assets/_yv-pages' + stem + '.html.gz');
    const html = gunzipSync(bytes).toString();
    const facts = pageFacts(url.pathname, html);
    assert.equal(facts.url, SITE_ORIGIN + social.url, path);
    assert.equal(facts.image, image, path);
    assert.ok(html.includes('data-yv-teammate="' + selection.query.replaceAll('&', '&amp;') + '"'), path);
  }
  return paths.length + images.length + siteLanguages.length * chartViews.length;
}

export async function checkStaticPages(paths = samples, request = fetch, read = readFile) {
  async function get(path, { headers = {}, prebuilt = false, status = 200 } = {}) {
    const url = new URL(path, loopback);
    assert.equal(url.origin, loopback, 'Local Worker only');
    const res = await request(url, { headers, redirect: 'error', signal: AbortSignal.timeout(20000) });
    assert.equal(res.status, status, path + ' HTTP ' + res.status);
    assert.equal(res.headers.get('x-yv-page') === 'prebuilt', prebuilt, path + ' prebuilt selection');
    if (!headers.rsc) assert.ok(!res.headers.has('x-yv-navigation'), path + ' returned Flight headers');
    if (prebuilt) {
      assert.ok(!res.headers.has('set-cookie'), path + ' sets cookies');
      assert.doesNotMatch(res.headers.get('x-robots-tag') ?? '', /\bnoindex\b/i, path);
    }
    return res;
  }
  for (const path of paths) {
    const [snapshot, live] = await Promise.all([get(path, { prebuilt: true }), get(path + '?probe=1')]);
    const [archived, fresh] = await Promise.all([snapshot.text(), live.text()]);
    assert.deepEqual(pageFacts(path, archived), pageFacts(path, fresh), path + ' differs from Next');
  }
  for (const headers of [{ cookie: 'probe=1' }, { authorization: 'Bearer local-probe' }]) {
    const bypass = await get(detail, { headers });
    await bypass.body?.cancel();
  }
  const rsc = await get(detail + '?_rsc=probe', { headers: { rsc: '1', accept: 'text/x-component' } });
  assert.match(rsc.headers.get('content-type') ?? '', /^text\/x-component\b/, 'RSC content type');
  assert.equal(rsc.headers.get('x-yv-navigation'), 'prebuilt', 'RSC navigation selection');
  assert.ok(!rsc.headers.has('x-yv-page'), 'RSC served with page headers');
  assert.ok(!rsc.headers.has('set-cookie'), 'RSC sets cookies');
  assert.equal(rsc.headers.get('cache-control'), 'private, no-store', 'RSC cache policy');
  const bytes = Buffer.from(await rsc.arrayBuffer());
  assert.ok(bytes.length && !/<!doctype html>/i.test(bytes.toString()), 'RSC served a document or empty body');
  assert.ok(bytes.equals(await read('.next/server/app' + detail + '.rsc')), detail + ' RSC differs from Next');
  const filtered = await get('/big-games?top=11');
  await filtered.body?.cancel();
  const missing = await get('/matches/0', { headers: { 'user-agent': 'Twitterbot' }, status: 404 });
  await missing.body?.cancel();
  const privateApi = await get('/api/studio/workspace', { status: 503 });
  assert.match(privateApi.headers.get('cache-control') ?? '', /private, no-store/);
  await privateApi.body?.cancel();
  return paths.length;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(await checkStaticPages(), 'static pages matched Next; private, filtered, missing and RSC checks passed.');
}
