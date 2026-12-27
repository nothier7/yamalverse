import assert from 'node:assert/strict';
import test from 'node:test';
import { versionedChart } from '../src/app/lib/chartCache.ts';
import { matchSocialImage, previewVersion } from '../src/app/lib/matchPreview.ts';
import { cupGames, movementImage } from '../src/app/lib/movement.ts';
import { opponentPreview } from '../src/app/lib/opponentTimeline.ts';
import { chartFilters, matchPreviewPath } from './verify-seo-images.mjs';

const origin = 'https://www.yamalverse.com';
const fixture = { id: 42, date: '2025-06-05', team: 'Spain', opponent: 'France',
  competition: 'UEFA Nations League', rating: '9.7', result_score: '5–4' };

test('match SEO accepts archived and corrected previews only for the exact match, locale and origin', () => {
  const archive = { 42: previewVersion(fixture) };
  const check = url => matchPreviewPath(url, origin, '42', 'pt-BR');
  const archived = matchSocialImage(fixture, 'pt', archive).url;
  const corrected = matchSocialImage({ ...fixture, rating: '9.8' }, 'pt', archive).url;
  assert.equal(check(archived), '/card-archive/42/' + archive[42] + '/pt-preview.png');
  assert.equal(check(corrected), '/cards/match/42/pt-preview.png');
  for (const url of [archived, corrected]) {
    for (const invalid of [url.replace('/42/', '/43/'), url.replace('pt-preview', 'es-preview'),
      url.replace(origin, 'https://example.invalid'), url + '?stats=goals', url.replace('preview', 'square')]) {
      assert.throws(() => check(invalid));
    }
  }
  assert.throws(() => check(archived.replace(archive[42], 'bad')));
});

test('the SEO verifier distinguishes the image version from page filters and leaves the original URL intact', () => {
  const href = versionedChart(movementImage('pt', 313), cupGames);
  const url = new URL(href, origin);
  assert.deepEqual([...chartFilters(url, 'pt-BR')], [['fixture', '313']]);
  assert.equal(url.href, origin + href);
  const opponent = new URL(versionedChart(opponentPreview('psg', 'en'), []), origin);
  assert.equal(chartFilters(opponent, 'en').toString(), 'opponent=psg');
  for (const bad of [movementImage('pt', 313), href + '&v=0123456789abcdef', href + '0',
    href.replace('locale=pt', 'locale=pt&locale=en'), href.replace('locale=pt', 'locale=es')]) {
    assert.throws(() => chartFilters(new URL(bad, origin), 'pt-BR'));
  }
});

test('unversioned competition, milestone and comparison previews still reject extra version parameters', () => {
  for (const path of ['/world-cup/chart', '/competitions/chart', '/yamal-vs-messi-vs-ronaldo/age-19/chart',
    '/opponents/compare/preview', '/big-games-preview', '/big-games/seasons/preview']) {
    const url = new URL(path + '?locale=es', origin);
    assert.equal(chartFilters(url, 'es').size, 0);
    url.searchParams.set('v', '0123456789abcdef');
    assert.throws(() => chartFilters(url, 'es'));
  }
});
