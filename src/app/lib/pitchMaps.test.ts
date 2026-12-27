import assert from 'node:assert/strict';
import test from 'node:test';
import fixtures from '../../../scripts/backfills/uefa-match-stats.json' with { type: 'json' };
import { pitchGames } from './pitchMapsData.ts';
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
