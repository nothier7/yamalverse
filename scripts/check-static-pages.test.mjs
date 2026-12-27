import assert from 'node:assert/strict';
import test from 'node:test';
import { checkStaticPages } from './check-static-pages.mjs';

const origin = 'https://www.yamalverse.com';
const detail = '/matches/158';
const translations = {
  en: detail, es: '/es/partidos/158', fr: '/fr/matchs/158', 'pt-BR': '/pt/jogos/158',
  ca: '/ca/partits/158', 'x-default': detail,
};
const html = '<html lang="en"><head><title>Match | Yamalverse</title>' +
  '<link rel="canonical" href="' + origin + detail + '"/>' +
  Object.entries(translations).map(([lang, path]) => '<link rel="alternate" hrefLang="' + lang +
    '" href="' + origin + path + '"/>').join('') +
  '<meta name="description" content="Barcelona vs Osasuna"/>' +
  '<meta property="og:image" content="' + origin + '/card-archive/158/aaaabbbbccccdddd/en-preview.png"/>' +
  '<meta name="twitter:image" content="' + origin + '/card-archive/158/aaaabbbbccccdddd/en-preview.png"/>' +
  '</head><body><main><header><time dateTime="2024-01-11"></time><h1>Barcelona vs Osasuna</h1>' +
  '<span>2</span><span>0</span><section><span>Player rating: </span><span>7.5</span>' +
  '<dl><dt>Minutes</dt><dd>40</dd></dl></section></header></main></body></html>';

function run({ snapshot = html, live = html, poison, rscDocument = false } = {}) {
  return checkStaticPages([detail], async (url, { headers, redirect }) => {
    assert.equal(url.origin, 'http://127.0.0.1:8787');
    assert.equal(redirect, 'error');
    const type = headers.cookie ? 'cookie' : headers.authorization ? 'auth' : headers.rsc ? 'rsc'
      : url.pathname === '/matches/0' ? 'missing' : url.pathname === '/api/studio/workspace' ? 'private'
      : url.searchParams.has('top') ? 'filter' : url.search ? 'probe' : 'snapshot';
    const built = type === 'snapshot' || type === poison;
    const status = type === 'missing' ? 404 : type === 'private' ? 503 : 200;
    const responseHeaders = new Headers({ 'cache-control': 'private, no-store' });
    if (built) responseHeaders.set('X-YV-Page', 'prebuilt');
    const rsc = type === 'rsc' && !rscDocument;
    responseHeaders.set('content-type', rsc ? 'text/x-component; charset=utf-8' : 'text/html');
    return new Response(rsc ? '0:{}' : built ? snapshot : live, { status, headers: responseHeaders });
  });
}

test('compares visible content, not streaming implementation details', async () => {
  assert.equal(await run({ live: html.replace('40', '<!-- -->40<script>token</script>') }), 1);
  await assert.rejects(run({ live: html.replace('40', '41') }), /differs from Next/);
});

test('rejects incorrect metadata and stale facts even if both versions agree', async () => {
  for (const [before, after, reason] of [
    ['lang="en"', 'lang="fr"', /language/],
    ['hrefLang="ca"', 'hrefLang="de"', /alternates/],
    [origin + detail, origin + '/matches/159', /canonical/],
    ['2024-01-11', '2024-01-12', /date/],
    ['<span>2', '<span>1', /score/],
    ['7.5', '7.6', /rating/],
  ]) {
    const stale = html.replace(before, after);
    await assert.rejects(run({ snapshot: stale, live: stale }), reason);
  }
});

test('bypass checks reject cached private, unknown, query and RSC requests', async () => {
  for (const poison of ['cookie', 'auth', 'private', 'missing', 'probe', 'filter', 'rsc']) {
    await assert.rejects(run({ poison }), /prebuilt selection/);
  }
  await assert.rejects(run({ rscDocument: true }), /RSC content type/);
});

test('the smoke check cannot follow a supplied off-machine URL', async () => {
  await assert.rejects(checkStaticPages(['//example.com'], () => assert.fail('fetch attempted')), /Local Worker only/);
});
