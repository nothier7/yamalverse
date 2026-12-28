import test from 'node:test';
import assert from 'node:assert/strict';
import { chartRequest, versionedChart } from './chartCache.ts';
import type { FoulMapData } from './foulMap';
import { foulMapChart, foulMapHref, matchesFoulChart, readFoulSelection, type FoulSelection } from './foulShare.ts';
import { foulMapSummary } from './foulShareReport.ts';
import { languageHref } from './locale.ts';
import { pressureChart, pressurePath, type PressureFilters } from './pressure.ts';
import { siteLanguages } from './siteLanguages.ts';

const club: PressureFilters = { team: 'Club', period: null, competition: 'La Liga', min: 90, opponent: 'real-madrid' };
const spain: PressureFilters = { team: 'International', period: 'year:2024', competition: 'UEFA Euro', min: 1, opponent: null };
const all: FoulSelection = { filters: club, zone: 'all', card: 'all' };

test('the default map is distinct from the scatter and ignores scatter-only filters', () => {
  assert.equal(foulMapHref('en', all), '/fouls-drawn?view=map');
  assert.equal(foulMapChart('en', all), '/fouls-drawn/map/chart?locale=en');
  assert.equal(pressureChart('en', club), '/fouls-drawn/chart?locale=en&min=90&opponent=real-madrid');
  const season = { ...club, period: 'season:2024/25', competition: 'all' };
  assert.equal(foulMapHref('es', { ...all, filters: season, card: 'red' }),
    '/es/faltas-recibidas?view=map&period=season%3A2024%2F25&competition=all&card=red');
});

test('all five share destinations, language switches and PNGs restore the same Spain year, competition, zone and card', () => {
  const selection: FoulSelection = { filters: spain, zone: 'right', card: 'second-yellow' };
  const query = 'team=international&period=year%3A2024&competition=UEFA+Euro&zone=right&card=second-yellow';
  for (const locale of siteLanguages) {
    const page = pressurePath(locale) + '?view=map&' + query;
    const share = new URL(foulMapHref(locale, selection, true));
    assert.equal(share.pathname + share.search, page + '&utm_source=statcard&utm_medium=share');
    assert.equal(share.hash, '#foul-map');
    assert.equal(languageHref(pressurePath('es'), share.searchParams), '/es/faltas-recibidas?view=map&' + query);
    assert.deepEqual(readFoulSelection(share.searchParams, spain), selection);
    assert.equal(foulMapHref(locale, selection), page);
    assert.equal(foulMapChart(locale, selection), '/fouls-drawn/map/chart?locale=' + locale + '&' + query);
  }
});

const map: FoulMapData = {
  games: 3, verified: 2,
  matches: [{
    id: 1, opponent: 'Test', date: '2024-05-12',
    sources: [{ name: 'ESPN', url: 'https://www.espn.com/example' }, { name: 'LaLiga', url: 'https://www.laliga.com/example' }],
    events: [
      { minute: '9′', zone: 'right', player: 'Player', position: { x: 72, y: 84 }, card: null },
      { minute: '10′', zone: 'right', player: 'Player', position: null, card: { kind: 'yellow', reason: null, minute: '10′' } },
    ],
  }],
};

test('the image query disallows unsupported, duplicate and unrelated inputs instead of showing a different selection', () => {
  const href = foulMapChart('en', all);
  const req = new Request('https://www.yamalverse.com' + versionedChart(href, map));
  const query = chartRequest(req)?.searchParams;
  assert.ok(query && matchesFoulChart(query, 'en', all));
  for (const extra of ['zone=unknown', 'card=all', 'card=red&card=yellow', 'locale=en', 'format=square', 'min=90', 'opponent=test', 'period=unknown']) {
    const bad = new URLSearchParams('locale=en&' + extra);
    assert.equal(matchesFoulChart(bad, 'en', readFoulSelection(bad, club)), false, extra);
  }
  assert.notEqual(versionedChart(href, map), versionedChart(href, { ...map, verified: 3 }));
});

test('the shared figures keep missing locations, partial game coverage and excluded zones distinct', () => {
  const full = foulMapSummary(map, all, 'en');
  assert.equal(full.plotted, '1/2');
  assert.equal(full.sources, 'ESPN / LaLiga');
  assert.equal(full.coverage, '2/3 games');
  assert.equal(full.zones.find(z => z.key === 'left')?.count, 0);
  assert.equal(full.cards.find(c => c.key === 'yellow')?.count, 1);
  const filtered = foulMapSummary(map, { ...all, zone: 'right', card: 'yellow' }, 'es');
  assert.equal(filtered.total, 1);
  assert.equal(filtered.plotted, '0/1');
  assert.equal(filtered.zones.find(z => z.key === 'left')?.count, null);
  assert.equal(filtered.cards.length, 1);
  assert.match(filtered.summary, /Banda derecha · Amarilla/);
  const empty = foulMapSummary(map, { ...all, card: 'red' }, 'en');
  assert.equal(empty.total, 0);
  assert.match(empty.summary, /No verified fouls/);
});
