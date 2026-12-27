import assert from 'node:assert/strict';
import test from 'node:test';
import fixtures from '../../../scripts/backfills/uefa-match-stats.json' with { type: 'json' };
import { attackingZones, pitchGames } from './pitchMapsData.ts';
import { caption, labels } from '../pitch-maps/labels.ts';
import { siteLanguages } from './siteLanguages.ts';
import { languageHref } from './locale.ts';
import { pitchReport, pitchHref, pitchImage, readPitchQuery } from './pitchMaps.ts';

const archive = fixtures.map(({ id, date, team, competition, opponent, score }) => {
  const year = Number(date.slice(0, 4)) - Number(date.slice(5, 7) < '07');
  return { id, date, team, competition, opponent, result_score: score.replace('-', '–'), season: year + '/' + String(year + 1).slice(2) };
});
const games = pitchGames([...archive].reverse());
const report = (search = '') => pitchReport(games, new URLSearchParams(search));

test('pitch data matches all UEFA fixtures by exact identity in chronological order', () => {
  assert.equal(games.length, 62);
  assert.deepEqual(games.map(g => g.date), archive.map(g => g.date).sort());
  assert.equal(new Set(games.map(g => g.id)).size, games.length);
  assert.equal(pitchGames(archive.map(g => ({ ...g, result_score: '8–9' }))).length, 0);
  assert.equal(pitchGames(archive.map(g => ({ ...g, opponent: null }))).length, 0);
  assert.equal(report()?.total, 123);
  assert.equal(report()?.covered, 46);
  assert.equal(report()?.map?.mapped, 95);
  assert.equal(report()?.map?.own, 40);
  assert.equal(report()?.map?.opposition, 55);
  const losses = report('metric=losses');
  assert.equal(losses?.total, 532);
  assert.equal(losses?.map?.mapped, 400);
  assert.equal(losses?.map?.peak, 105);
});

test('EURO final 0+0 is a confirmed empty map, totals-only zero at Georgia is not', () => {
  assert.deepEqual(report('fixture=192')?.map?.cells, Array(18).fill(0));
  assert.equal(report('fixture=192')?.covered, 1);
  assert.equal(report('fixture=133')?.total, 0);
  assert.equal(report('fixture=133')?.map, null);
  assert.equal(report('competition=wcq')?.map, null);
  assert.equal(report('competition=nations')?.covered, 2);
});

test('tournament, period, match and stat persist through image export and language changes', () => {
  assert.equal(report('competition=ucl&period=2024-25')?.count, 13);
  const query = 'competition=ucl&period=2024-25&fixture=246&metric=losses';
  const r = report(query);
  assert.ok(r);
  assert.equal(r.match?.opponent, 'Inter');
  assert.equal(r.total, 18);
  assert.equal(r.map?.cells[16], 10);
  assert.equal(r.map?.opposition, 15);
  assert.equal(pitchHref('fr', r.filters), '/fr/cartes-du-terrain?' + query);
  assert.equal(languageHref('/pt/mapas-de-campo', new URLSearchParams(query + '&utm_medium=share')), '/pt/mapas-de-campo?' + query);
  assert.equal(pitchImage('es', r.filters, true), '/pitch-maps/chart?' + query + '&locale=es&format=square');
  assert.equal(report('competition=euro&fixture=246')?.match, undefined);
  assert.equal(report('competition=euro&period=2024')?.count, 7);
});

test('pitch image requests cannot override counts or smuggle ambiguous filters', () => {
  for (const s of ['fixture=0', 'metric=goals', 'metric=losses&metric=losses', 'count=12', 'format=foo', 'period=1', 'competition=laliga']) {
    assert.equal(readPitchQuery(new URLSearchParams('locale=ca&' + s)), null);
  }
});

test('UEFA attacking totals and mapped subsets remain distinct across all 62 reports', () => {
  for (const [metric, total, mapped, covered, split] of [
    ['delivery', 1877, 1385, 46, [['finalThird', 719], ['deeper', 666]]],
    ['reception', 2623, 1951, 46, [['finalThird', 1139], ['deeper', 812]]],
    ['attempts', 208, 152, 42, [['central', 109], ['wide', 43]]],
  ] as const) {
    const r = report('metric=' + metric);
    assert.ok(r?.map);
    assert.deepEqual([r.count, r.total, r.map.mapped, r.covered], [62, total, mapped, covered]);
    assert.deepEqual(r.map.split, split);
    for (const game of games) {
      const sample = report('fixture=' + game.id + '&metric=' + metric);
      assert.ok(sample);
      assert.equal(sample.match?.id, game.id);
      assert.ok(Number.isInteger(sample.total));
      if (sample.map) assert.equal(sample.map.mapped, sample.total);
    }
    for (const locale of siteLanguages) {
      assert.ok(caption(r, locale).includes(labels[locale][metric] + ': ' + total));
      assert.ok(pitchHref(locale, r.filters).endsWith('?metric=' + metric));
      for (const square of [false, true]) {
        const url: URL = new URL(pitchImage(locale, r.filters, square), 'https://www.yamalverse.com');
        assert.deepEqual(readPitchQuery(url.searchParams), { locale, square });
        assert.deepEqual(report(url.search.slice(1))?.map, r.map);
      }
    }
  }
});

test('an absent shot grid is not an empty map and malformed grids cannot supply locations', () => {
  const zero = report('fixture=146&metric=attempts');
  assert.equal(zero?.total, 0);
  assert.equal(zero?.map, null);
  assert.equal(report('fixture=133&metric=delivery')?.map, null);
  assert.equal(report('fixture=246&metric=reception')?.map?.cells[16], 49);
  const grid = ','.repeat(17);
  assert.deepEqual(attackingZones(grid + '3', 3), [...Array(17).fill(0), 3]);
  for (const raw of [undefined, '3', grid + '3.0', grid + '003,', grid + '2', grid + '-3']) {
    assert.equal(attackingZones(raw, 3), null);
  }
});
