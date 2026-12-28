import assert from 'node:assert/strict';
import test from 'node:test';
// Set up the same AsyncLocalStorage that Next provides in its server process.
import 'next/dist/server/node-environment-baseline.js';
import { getRedirectUrl, getRewrittenUrl, unstable_getResponseFromNextConfig } from 'next/experimental/testing/server.js';
import nextConfig from '../next.config.ts';
import { filterLink } from '../src/app/chance-creation/filterLink.ts';
import { chanceViews } from '../src/app/lib/chanceViews.ts';
import { canonicalPath, siteAlternates, siteLanguage, siteLanguages } from '../src/app/lib/siteLanguages.ts';
import { viewParameters } from '../src/app/lib/locale.ts';

const origin = 'https://www.yamalverse.com';
const route = (path, headers) => unstable_getResponseFromNextConfig({ nextConfig, url: origin + path, headers });

test('only compound Chance Creation controls discourage crawling, without changing any destination', () => {
  for (const suffix of ['', '?view=map', '?sort=goals#recipients', '?player=raphinha#partnership']) {
    const href = '/chance-creation' + suffix;
    assert.deepEqual(filterLink(href), { href });
  }
  for (const suffix of ['?player=raphinha&sort=goals#recipients', '?view=map&player=pedri', '?view=keepers&keeper=9#keeper-map']) {
    const href = '/es/creacion-de-ocasiones' + suffix;
    assert.deepEqual(filterLink(href), { href, rel: 'nofollow' });
  }
});

test('localized defaults and bare Chance Creation tabs use a bounded ISR set with matching navigation', async () => {
  const destinations = new Set();
  for (const locale of siteLanguages) {
    const path = siteAlternates('/chance-creation', locale).canonical;
    for (const view of chanceViews) {
      const query = view === 'partners' ? '' : '?view=' + view;
      const rewritten = getRewrittenUrl(await route(path + query));
      if (process.env.NEXT_PUBLIC_HOSTING_PLATFORM === 'cloudflare') {
        assert.equal(rewritten, null);
        continue;
      }
      const destination = new URL(rewritten).pathname;
      assert.equal(destination, '/chance-creation/preset/' + locale + '/' + view);
      assert.equal(siteLanguage(destination), siteLanguage(path));
      assert.equal(canonicalPath(destination), canonicalPath(path));
      assert.equal(getRedirectUrl(await route(destination)), origin + path + query);
      destinations.add(destination);
    }
  }
  if (process.env.NEXT_PUBLIC_HOSTING_PLATFORM !== 'cloudflare') {
    assert.equal(destinations.size, siteLanguages.length * chanceViews.length);
    const flight = await route('/es/creacion-de-ocasiones?view=map&utm_source=x&_rsc=abc', { rsc: '1' });
    assert.equal(new URL(getRewrittenUrl(flight)).pathname, '/chance-creation/preset/es/map');
  }
});

test('custom filters, invalid tabs, player selections and image paths never become preset responses', async () => {
  const path = '/chance-creation';
  for (const key of viewParameters(path)) {
    if (key === 'view') continue;
    for (const prefix of ['?', '?view=expected&']) {
      assert.equal(getRewrittenUrl(await route(path + prefix + key + '=x')), null, key);
    }
  }
  for (const suffix of ['?view=unknown', '?view=expected&player=raphinha', '?team=club&team=spain',
    '?view=map&player=pedri&player=raphinha', '/chart?locale=en&view=network']) {
    assert.equal(getRewrittenUrl(await route(path + suffix)), null, suffix);
  }
});
