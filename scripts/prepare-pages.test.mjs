import assert from 'node:assert/strict';
import test from 'node:test';
import { gzipSync } from 'node:zlib';
import { handle } from '../cloudflare/public-cache.mjs';
import { chanceShareUrl, chanceImage } from '../src/app/lib/chanceShare.ts';
import { localizedPath, siteLanguages } from '../src/app/lib/siteLanguages.ts';
import { SITE_ORIGIN } from '../src/app/lib/siteOrigin.ts';
import { preparedSearchKey, registerVariant } from './prepare-pages.mjs';

test('only validated Big Games filters can enter the prepared search index', () => {
  const key = query => preparedSearchKey(new URL('/big-games?' + query, SITE_ORIGIN));
  assert.equal(key('view=ranked&top=20&q=England'), '/big-games?q=England&top=20&view=ranked');
  for (const query of ['', 'view=ranked&top=11', 'q=England&q=France', 'q=England%0A', 'q=England&token=x']) {
    assert.throws(() => key(query), /Invalid Big Games search/);
  }
});

test('all shot part and goals presets are revision-checked and exact across locales', async () => {
  const manifest = { paths: {}, variants: {}, revisions: { archive: 'original' } };
  const assets = new Map();
  const env = { ASSETS: { fetch: req => new Response(gzipSync(assets.get(new URL(req.url).pathname)),
    { headers: { 'Content-Type': 'application/gzip' } }) } };
  const get = (url, headers, revision = 'original') => handle(new Request(url, { headers }), env, {},
    { fetch: () => new Response('Next') }, {}, revision, {
      match: () => new Response(revision, { headers: { 'X-YV-Checked': '1000' } }),
    }, { manifest, now: () => 2000 });
  for (const locale of siteLanguages) {
    const path = localizedPath('/shooting/shot-map', locale);
    manifest.paths[path] = 'archive';
    for (const part of ['', 'left', 'right', 'head']) for (const goals of [false, true]) {
      const query = [part && 'part=' + part, goals && 'goals=1'].filter(Boolean).join('&');
      if (!query) continue;
      const direct = SITE_ORIGIN + path + '?' + query;
      const chart = '/shooting/shot-map/chart?' + query.replaceAll('&', '&amp;') + '&amp;locale=' + locale;
      const image = SITE_ORIGIN + chart + '&amp;v=0123456789abcdef';
      const html = '<meta property="og:url" content="' + direct.replaceAll('&', '&amp;') +
        '"><meta property="og:image" content="' + image + '"><meta name="twitter:image" content="' + image +
        '"><a download="map.png" href="' + chart + '&amp;format=square&amp;v=0123456789abcdef"></a>';
      assert.throws(() => registerVariant({}, path, locale, query, html.split('<a ')[0]), /Mismatched chart document/);
      const stem = registerVariant(manifest.variants, path, locale, query, html);
      assets.set('/_yv-pages' + stem + '.html.gz', html);
      for (const url of new Set([direct, SITE_ORIGIN + path + '?' + query.split('&').reverse().join('&')])) {
        const response = await get(url);
        assert.equal(response.headers.get('x-yv-page'), 'prebuilt');
        assert.equal(await response.text(), html);
      }
    }
    const direct = SITE_ORIGIN + path + '?part=left&goals=1';
    for (const extra of ['part=head', 'goals=0', 'fixture=20', 'provider=fotmob', 'code=private']) {
      assert.equal(await (await get(direct + '&' + extra)).text(), 'Next');
    }
    assert.equal(await (await get(direct, { cookie: 'session=x' })).text(), 'Next');
    assert.equal(await (await get(direct, {}, 'corrected')).text(), 'Next');
  }
  assert.equal(assets.size, 35);
  assert.equal(Object.keys(manifest.variants).length, 50);
});

test('all chance presets serve their own localized document for direct and tracked links only', async () => {
  const chances = siteLanguages.map(locale => localizedPath('/chance-creation', locale));
  const manifest = { chances, paths: Object.fromEntries(chances.map(path => [path, 'build'])), variants: {} };
  const assets = new Map();
  const env = { ASSETS: { fetch: req => new Response(gzipSync(assets.get(new URL(req.url).pathname)),
    { headers: { 'Content-Type': 'application/gzip' } }) } };
  const get = url => handle(new Request(url), env, {}, { fetch: () => new Response('Next') }, {}, 'test', {}, { manifest });
  for (const locale of siteLanguages) {
    const path = localizedPath('/chance-creation', locale);
    for (const view of ['map', 'finishing', 'quality', 'big', 'keepers', 'scatter', 'assists', 'network', 'zones', 'expected']) {
      const filters = { view, team: 'all', period: 'all', competition: 'all', sort: 'chances', player: '', keeper: '', minimum: 5 };
      const query = 'view=' + view;
      const direct = SITE_ORIGIN + path + '?' + query;
      const tracked = chanceShareUrl(locale, filters);
      assert.equal(tracked, direct + '&utm_source=statcard&utm_medium=share');
      const image = SITE_ORIGIN + chanceImage(locale, filters).replaceAll('&', '&amp;') + '&amp;v=0123456789abcdef';
      const html = '<meta property="og:url" content="' + direct + '"><meta property="og:image" content="' + image +
        '"><meta name="twitter:image" content="' + image + '"><main data-yv-chance-view="' + view + '"></main>';
      for (const bad of [html.replace('data-yv-chance-view', 'other'), html.replace(direct, SITE_ORIGIN + path),
        html.replace(image, image.replace('&amp;view=' + view, ''))]) {
        assert.throws(() => registerVariant({}, path, locale, query, bad), /Mismatched chart document/);
      }
      const stem = registerVariant(manifest.variants, path, locale, query, html);
      assets.set('/_yv-pages' + stem + '.html.gz', html);
      for (const url of [direct, tracked]) {
        const response = await get(url);
        assert.equal(response.headers.get('x-yv-page'), 'prebuilt');
        if (url === tracked) assert.equal(response.headers.get('cache-control'), 'private, no-store');
        assert.equal(await response.text(), html);
      }
      for (const extra of ['team=spain', 'view=map', 'player=raphinha', 'utm_medium=share', 'code=private']) {
        assert.equal(await (await get(tracked + '&' + extra)).text(), 'Next');
      }
    }
  }
  assert.equal(assets.size, 50);
  assert.equal(Object.keys(manifest.variants).length, 50);
});
