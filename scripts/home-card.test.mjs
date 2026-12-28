import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { gzipSync } from 'node:zlib';
import { homeCardTemplate, insertHomeCard } from '../cloudflare/home-card.mjs';
import { homeRevision } from '../src/app/lib/homeRevision.ts';
import { insightMarkup } from '../src/app/lib/ai-insights/insightMarkup.ts';
import { builtPage } from '../cloudflare/pages.mjs';
import { refreshHome } from '../cloudflare/home.mjs';

const attrs = { 'aria-labelledby': 'home-insight-title', className: 'card' };
const model = JSON.stringify(['$', 'aside', null, { ...attrs, children: [['$', 'p', null, { children: 'Form guide' }], '$L13'] }]);
const flight = '3f:' + model + '\n';
const html = '<aside aria-labelledby="home-insight-title" class="card"><p class="copy">Form guide</p></aside>' +
  '<script>self.__next_f.push(' + JSON.stringify([1, flight]) + ')</script>';
const template = homeCardTemplate(html, flight);
const news = {
  generated_at: '2027-01-02T08:00:00Z', expires_at: '2027-01-02T08:02:00Z',
  headline: 'News </script><script>alert(1)</script> & 👑', summary: 'Quotes " and $& \u2028',
  bullets: ['<b>one</b>'], sources: [{ source: 'Team & Co', url: 'https://example.org/a?b=1&c=2' }],
};

test('homepage revisions retain the exact public Web Crypto digest across runtime changes', async () => {
  const latest = '2027-01-02';
  const day = { fixture: null, selection: 'unknown', partial: false, now: Date.parse(news.generated_at) };
  const input = [latest, null, false, null, null, [news.generated_at, news.expires_at, news.headline,
    news.summary, news.bullets, news.sources.map(s => [s.source, s.title, s.url])]];
  const legacy = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(input)));
  assert.equal(await homeRevision(day, latest, news), Buffer.from(legacy).toString('hex'));
});

test('repeated HTML and Flight renders share only the shell bytes, never the previous story', async () => {
  for (const summary of ['First 🏆', 'Second <story> & é']) {
    const markup = insightMarkup({ ...news, summary });
    const full = insertHomeCard(template, markup, false);
    const route = insertHomeCard(template, markup, true);
    assert.ok(full instanceof Uint8Array && route instanceof Uint8Array);
    const document = await new Response(full).text();
    const payload = await new Response(route).text();
    assert.ok(document.includes(markup));
    assert.equal(JSON.parse(document.split('push(')[1].split(')</script>')[0])[1], payload);
    assert.equal(JSON.parse(payload.slice(3))[3].dangerouslySetInnerHTML.__html, markup);
    assert.equal(document.includes('First 🏆'), summary === 'First 🏆');
  }
});

test('the installed Next decoder hydrates the same card, even with long Unicode text', async () => {
  const require = createRequire(import.meta.url);
  const { createFromReadableStream } = require('next/dist/compiled/react-server-dom-webpack/client.edge');
  const { renderToStaticMarkup } = require('react-dom/server');
  const markup = insightMarkup({ ...news, summary: '👑'.repeat(2100) });
  const payload = insertHomeCard(template, markup, true).toString().replace(/^3f:/, '0:');
  const card = await createFromReadableStream(new Response(payload).body, {
    serverConsumerManifest: { moduleMap: {}, serverModuleMap: {}, moduleLoading: null },
  });
  assert.ok(insertHomeCard(template, markup, false).includes(renderToStaticMarkup(card)));
});

test('server content, embedded hydration and standalone Flight agree and escape untrusted text', () => {
  const markup = insightMarkup(news);
  const document = insertHomeCard(template, markup, false).toString();
  const payload = insertHomeCard(template, markup, true).toString();
  const embedded = JSON.parse(document.split('push(')[1].split(')</script>')[0])[1];
  assert.equal(embedded, payload);
  assert.equal(JSON.parse(payload.slice(3))[3].dangerouslySetInnerHTML.__html, markup);
  assert.match(document, /&lt;\/script&gt;/);
  assert.match(document, /<li>&lt;b&gt;one&lt;\/b&gt;<\/li>/);
  assert.match(document, /href="https:\/\/example.org\/a\?b=1&amp;c=2"/);
  assert.doesNotMatch(document, /Form guide|<script>alert/);
  assert.throws(() => insightMarkup({ ...news, sources: [{ source: 'x', url: 'javascript:alert(1)' }] }));
  assert.throws(() => homeCardTemplate(html, flight + flight));
  assert.throws(() => homeCardTemplate(html.replace('Form guide', 'Not news'), flight));
});

async function setup() {
  const state = { time: Date.parse(news.generated_at), news, reads: 0, assets: 0 };
  const latest = '2027-01-01';
  const digest = await homeRevision({ fixture: null, selection: 'unknown', partial: false, now: state.time }, latest);
  const cache = new Map();
  const options = {
    settings: { NEXT_PUBLIC_SUPABASE_URL: 'https://public.invalid' },
    manifest: { homes: { '/': digest }, paths: { '/': 'build' }, latest, homeCard: template, flight: { '/': {} } },
    cacheKey: key => key, cache: { match: key => cache.get(key)?.clone(), put: async (key, res) => cache.set(key, res) },
    ctx: { waitUntil() {} }, now: () => state.time,
    request(input) {
      const path = new URL(input).pathname;
      if (path.endsWith('ai_insights')) {
        state.reads++;
        return Response.json(state.news ? [state.news] : []);
      }
      return Response.json({ team: { id: path.split('/').at(-2) }, events: [] });
    },
    env: { ASSETS: { fetch: req => {
      state.assets++;
      return new Response(gzipSync(req.url.endsWith('rsc.gz') ? flight : html),
      { headers: { 'content-type': 'application/gzip' } });
    } } },
  };
  state.load = async (rsc = false) => {
    const url = new URL('https://public.invalid/' + (rsc ? '?_rsc=test' : ''));
    const client = new Request(url, { headers: rsc ? { rsc: '1' } : {} });
    return (await builtPage({ ...options, url, client }))?.text();
  };
  state.refresh = () => refreshHome(options);
  state.manifest = options.manifest;
  return state;
}

test('foreground and scheduled insight changes use the same shell until exact expiry', async () => {
  const s = await setup();
  assert.match(await s.load(), /News/);
  assert.match(await s.load(true), /News/);
  assert.equal(s.reads, 1);
  assert.equal(s.assets, 0, 'Live news must not decompress a static document');
  s.news = { ...news, headline: 'Correction' };
  assert.equal(await s.refresh(), true);
  assert.match(await s.load(), /Correction/);
  s.time = Date.parse(news.expires_at);
  assert.equal(await s.load(), html);
  assert.equal(await s.load(true), flight);
  assert.equal(s.assets, 2);
});

test('missing and pre-match news use form; unrelated revision mismatches bypass the shell', async () => {
  const s = await setup();
  s.news = null;
  assert.equal(await s.load(), html);
  s.news = { ...news, generated_at: '2026-12-30' };
  assert.equal(await s.refresh(), true);
  assert.equal(await s.load(), html);
  s.manifest.homes['/'] = 'changed';
  assert.equal(await s.refresh(), false);
  assert.equal(await s.load(), undefined);
});
