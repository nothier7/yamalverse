import assert from 'node:assert/strict';
import test from 'node:test';
import { gzipSync } from 'node:zlib';
import { handle } from '../cloudflare/public-cache.mjs';
import { previewDocument } from '../cloudflare/shared.mjs';
import { studioTemplate } from '../cloudflare/preview-document.mjs';
import { sharedInputs } from './shared-inputs.mjs';
import { bigGameReport } from '../src/app/lib/bigGameReport.ts';
import { bigGameSocial } from '../src/app/lib/bigGameSocial.ts';
import { cutoff, labels, names, teams } from '../src/app/lib/careerRaceLabels.ts';
import { readProject, studioView } from '../src/app/lib/creatorStudio.ts';
import { messiArchive } from '../src/app/lib/messiArchive.ts';
import { ronaldoArchive } from '../src/app/lib/ronaldoArchive.ts';

const origin = 'https://www.yamalverse.com';
const club = { team: 'Barcelona', type: 'Club', opponent: 'Real Madrid', competition: 'La Liga',
  year: '2024', season: '2024/25', minutes: 90, rating: 8, result_score: '3-1', round: null };
const rows = [
  { ...club, id: 3, date: '2024-10-26', goals: 2, assists: 1, internal_notes: 'never publish' },
  { ...club, id: 1, date: '2023-10-28', year: '2023', season: '2023/24', goals: 0, assists: 1 },
  { ...club, id: 2, date: '2024-07-14', team: 'Spain', type: 'International', opponent: 'England',
    competition: 'UEFA Euro', round: 'Final', goals: 0, assists: 1, result_score: '2-1' },
];
const inputs = JSON.parse(JSON.stringify(sharedInputs(rows)));
const studio = { yamal: rows, archive: { messi: messiArchive, ronaldo: ronaldoArchive } };
const script = '<script>self.__next_f.push([1,"unchanged"])</script>';
const fallback = '<a href="/">Full report</a></noscript>';
const escape = text => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;')
  .replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function shell(kind) {
  const tags = ['og:url', 'og:description', 'og:image', 'og:image:alt', 'og:image:type', 'twitter:image:type',
    'twitter:description', 'twitter:image', 'twitter:image:alt'].map(key =>
    '<meta ' + (key.startsWith('og:') ? 'property' : 'name') + '="' + key + '" content="old"/>');
  return '<html><head>' + tags.join('') + '</head><body><main data-yv-shell="' + kind +
    '"><noscript>' + fallback + '</main>' + script + '</body></html>';
}

function checkMetadata(html, summary, image, path) {
  const head = html.split('</head>')[0];
  for (const prefix of ['og', 'twitter']) {
    for (const [tag, value] of [['description', summary], ['image:alt', summary], ['image', origin + image]]) {
      assert.ok(head.includes('="' + prefix + ':' + tag + '" content="' + escape(value) + '"'), tag);
    }
  }
  assert.ok(head.includes('property="og:url" content="' + escape(origin + path) + '"'));
  assert.ok(html.includes('</section>' + fallback + '</main>' + script));
}

test('shared inputs order games, keep only public columns and reject invalid tracks', () => {
  assert.deepEqual(inputs.entries.map(entry => entry.match.id), [3, 2, 1]);
  assert.deepEqual(inputs.tracks.yamal.all.map(point => point.ga), [1, 2, 5]);
  assert.equal(JSON.stringify(inputs).includes('never publish'), false);
  for (const change of [{ date: 'not a date' }, { type: null }]) {
    assert.throws(() => sharedInputs([{ ...rows[0], ...change }]), /Invalid career track/);
  }
});

test('Studio documents match editor scores, team horizons and clamped positions', () => {
  for (const query of [
    'rival=ronaldo&mode=games&stat=goals&at=999999',
    'locale=es&mode=games&team=club&rival=messi&stat=assists&at=1',
    'locale=fr&mode=games&team=international&rival=both&stat=ga',
    'locale=en&mode=age&team=all&stat=ga&at=1',
    'locale=es&mode=age&team=international&rival=ronaldo&stat=assists&at=999999',
    'locale=fr&mode=age&team=club&rival=messi&stat=ga&at=6230',
  ]) {
    const url = new URL('/studio?' + query, origin);
    const project = readProject(Object.fromEntries(url.searchParams));
    const { score, selected: { mode, team, locale, rival, stat } } = studioView(studio, project);
    const scores = score.entries.map(({ player, line }) => labels[player].name + ' ' + (line[stat] ?? '—'));
    const summary = [cutoff(mode, score.at, locale), teams(locale, rival)[team], names[locale][stat],
      scores.join(' / ')].join(' · ');
    const html = previewDocument(shell('studio'), 'studio', url, inputs);
    checkMetadata(html, summary, '/og-image.jpeg', '/studio?' + query);
    assert.ok(html.includes('<section data-yv-result="studio"><p lang="' + locale + '">' + escape(summary) + '</p>'), query);
  }
});

test('Studio links reuse the build shell without fetching or inflating a per-request asset', async () => {
  const html = shell('studio').replace('unchanged', '⚽ Yamal · '.repeat(12000));
  const manifest = { shared: inputs, paths: { '/studio': 'build' }, shells: { '/studio': 'studio' },
    studio: studioTemplate(html) };
  let reads = 0;
  const env = { ASSETS: { fetch: () => { reads++; return new Response('unexpected'); } } };
  const app = { fetch: () => new Response('Next') };
  for (const query of ['rival=ronaldo&mode=games&at=100', 'at=100&mode=games&rival=ronaldo',
    'locale=es&team=club&mode=age&stat=ga&rival=messi']) {
    const url = new URL('/studio?' + query, origin);
    for (const method of ['GET', 'HEAD']) {
      const response = await handle(new Request(url, { method }), env, {}, app, {}, 'build', {}, { manifest });
      assert.equal(response.headers.get('x-yv-result'), 'indexed');
      assert.equal(response.headers.get('cache-control'), 'private, no-store');
      assert.equal(response.headers.get('content-encoding'), null);
      assert.equal(await response.text(), method === 'HEAD' ? '' : previewDocument(html, 'studio', url, inputs));
    }
  }
  assert.equal(reads, 0);
  assert.throws(() => studioTemplate(html.replace('<noscript><a', '')), /Studio/);
});

test('indexed Studio and Big Games shells preserve every byte after the preview, including hydration', async () => {
  const manifest = { shared: inputs, paths: { '/studio': 'build', '/big-games': 'build' },
    shells: { '/studio': 'studio', '/big-games': 'big-games' } };
  let bytes;
  const env = { ASSETS: { fetch: () => new Response(bytes, { headers: { 'content-type': 'application/gzip' } }) } };
  const app = { fetch: () => new Response('Next') };
  const get = (url, headers) => handle(new Request(url, { headers }), env, {}, app, {}, 'build', {}, { manifest });
  for (const path of [
    '/studio?at=100&mode=games&rival=ronaldo&stat=goals',
    '/studio?rival=ronaldo&mode=games&stat=goals&at=100',
    '/studio?locale=ca&team=club&mode=age&stat=ga&rival=messi',
    '/big-games?q=England&view=ranked&top=20',
  ]) {
    const url = new URL(path, origin);
    const kind = manifest.shells[url.pathname];
    const html = shell(kind).replace('<body>', '<body>Barça × España')
      .replace('unchanged', '⚽ Yamal · '.repeat(12000));
    const expected = previewDocument(html, kind, url, inputs);
    bytes = gzipSync(html);
    for (const headers of [{ 'accept-encoding': 'gzip' }, { 'user-agent': 'Twitterbot' }]) {
      const response = await get(url, headers);
      assert.equal(response.headers.get('cache-control'), 'private, no-store');
      assert.equal(response.headers.get('content-encoding'), null);
      assert.equal(response.headers.get('x-yv-result'), 'indexed');
      assert.equal(await response.text(), expected);
    }
    bytes = bytes.subarray(0, -4);
    assert.equal(await (await get(url)).text(), 'Next');
  }
});

test('an empty Studio archive has no result in either mode', () => {
  const empty = sharedInputs([]);
  for (const mode of ['games', 'age']) {
    const url = new URL('/studio?mode=' + mode, origin);
    assert.equal(studioView({ ...studio, yamal: [] }, readProject({ mode })), null);
    assert.equal(previewDocument(shell('studio'), 'studio', url, empty), null);
  }
});

test('localized Big Games records use the filtered social summary, image and match links', () => {
  for (const [locale, path, link] of [
    ['en', '/big-games?view=ranked&top=20&q=England', '/matches/2'],
    ['es', '/es/grandes-partidos?view=knockout&round=finals&q=Inglaterra', '/es/partidos/2'],
    ['fr', '/fr/grands-matchs?team=club&view=ranked&period=season%3A2024%2F25&q=Real+Madrid', '/fr/matchs/3'],
  ]) {
    const url = new URL(path, origin);
    const social = bigGameSocial(bigGameReport(inputs.entries, url.searchParams, locale), locale);
    const html = previewDocument(shell('big-games'), 'big-games', url, inputs);
    checkMetadata(html, social.summary, social.image.url, social.url);
    assert.ok(html.includes('<section data-yv-result="big-games"><p>' + escape(social.summary) + '</p>'));
    assert.deepEqual([...html.matchAll(/<li><a href="([^"]+)"/g)].map(match => match[1]), [link]);
  }
});

test('unmatched hostile query cannot change metadata hosts, scripts or links', () => {
  const url = new URL('/big-games?view=ranked', origin);
  url.searchParams.set('q', '"><script>untrusted()</script>&$&');
  const html = previewDocument(shell('big-games'), 'big-games', url, inputs);
  assert.doesNotMatch(html, /untrusted|<li>/);
  assert.ok(html.includes('property="og:image" content="' + origin + '/og-image.jpeg"'));
  for (const name of ['og', 'twitter']) assert.ok(html.includes('="' + name + ':image:type" content="image/jpeg"'));
  assert.deepEqual(html.match(/<script>.*?<\/script>/g), [script]);
});

test('a matching query and archive name remain data in URLs, attributes and match text', () => {
  const opponent = 'Example "A" & <B> $&';
  const url = new URL('/big-games?view=knockout', origin);
  url.searchParams.set('q', opponent);
  const data = sharedInputs([{ ...rows[2], opponent }]);
  const html = previewDocument(shell('big-games'), 'big-games', url, data);
  const social = bigGameSocial(bigGameReport(data.entries, url.searchParams, 'en'), 'en');
  checkMetadata(html, social.summary, social.image.url, social.url);
  assert.ok(html.includes('q=Example+%22A%22+%26+%3CB%3E+%24%26'));
  assert.ok(html.includes('2-1 · Example &quot;A&quot; &amp; &lt;B&gt; $&amp; · Goals: 0'));
  assert.doesNotMatch(html, /<B>|"A"/);
});

test('out-of-range match pages keep the full selection summary and last page of links', () => {
  const entries = sharedInputs(Array.from({ length: 22 }, (_, i) => ({ ...rows[0], id: i + 1 })));
  const url = new URL('/big-games?view=ranked&page=99', origin);
  const html = previewDocument(shell('big-games'), 'big-games', url, entries);
  assert.match(html, /Games: 22 · Goals: 44 · Assists: 22/);
  assert.deepEqual([...html.matchAll(/<li><a href="([^"]+)"/g)].map(match => match[1]), ['/matches/2', '/matches/1']);
  assert.doesNotMatch(html, /page=99/);
});

test('malformed or mismatched shells cannot masquerade as selected documents', () => {
  const url = new URL('/studio?mode=games', origin);
  for (const marker of ['</head>', 'data-yv-shell="studio"', 'property="og:image"', 'name="twitter:description"', '<noscript><a']) {
    assert.equal(previewDocument(shell('studio').replace(marker, ''), 'studio', url, inputs), null, marker);
  }
});
