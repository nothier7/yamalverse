import assert from 'node:assert/strict';
import test from 'node:test';
import ledger from '../../../scripts/backfills/score-sequences.json' with { type: 'json' };
import { buildChanceCreationReport, chanceCreationPath, chanceSorts } from './chanceCreation.ts';
import { canShareChances, chanceChartQuery, chanceImage, chanceLeaders, chanceShareMetadata, chanceShareUrl } from './chanceShare.ts';
import { chartRequest, versionedChart } from './chartCache.ts';
import { arrivalAction } from './engagement.ts';
import { siteLanguages } from './siteLanguages.ts';
import { SITE_ORIGIN } from './siteOrigin.ts';

const games = ledger.reports.map(r => {
  const start = Number(r.date.slice(0, 4)) - Number(r.date.slice(5, 7) < '08');
  return {
    id: r.id, date: r.date, team: r.team, opponent: r.opponent, result_score: r.score.replace('-', '–'),
    competition: r.competition, season: start + '/' + String(start + 1).slice(2),
    goals: r.goals.filter(g => g.role === 'goal').length, assists: r.goals.filter(g => g.role === 'assist').length,
  };
});
const run = (query = '') => buildChanceCreationReport(games, Object.fromEntries(new URLSearchParams(query)));

test('share cards count documented shots, not provider differences, and preserve rank outside the crop', () => {
  const report = run('player=marc-pubill');
  assert.deepEqual([report.covered, report.chances, report.goals, report.unconverted, report.missed], [208, 380, 73, 307, 119]);
  assert.ok(report.selected);
  for (const square of [false, true]) {
    const visible = chanceLeaders(report, square);
    assert.equal(visible.length, square ? 9 : 5);
    assert.equal(visible.at(-1)?.slug, report.selected.slug);
    assert.equal(visible.at(-1)?.rank, report.players.indexOf(report.selected) + 1);
    assert.equal(new Set(visible.map(p => p.slug)).size, visible.length);
    assert.equal(visible[0].name, 'Raphinha');
  }
});

test('localized previews, downloads and tracked links reopen the exact filtered selection', () => {
  const scope = 'team=club&period=2025-26&competition=La+Liga';
  const selections = [
    ...chanceSorts.map(sort => scope + (sort === 'chances' ? '' : '&sort=' + sort)),
    'view=map&' + scope + '&sort=goals',
    'view=finishing&' + scope + '&sort=goals',
  ];
  for (const locale of siteLanguages) {
    const overview = run();
    assert.match(chanceShareMetadata(locale, overview).openGraph.images[0].url,
      new RegExp('^/chance-creation/chart\\?locale=' + locale + '&v=[a-f0-9]{16}$'));
    for (const selection of selections) {
      const search = selection + '&player=raphinha';
      const report = run(search);
      assert.ok(report.selected);
      const { filters } = report;
      const link = new URL(chanceShareUrl(locale, filters));
      assert.equal(arrivalAction(link), 'arrival');
      link.searchParams.delete('utm_source');
      link.searchParams.delete('utm_medium');
      assert.equal(link.search, '?' + search);
      assert.equal(link.href, SITE_ORIGIN + chanceCreationPath(locale, filters));
      const { openGraph, twitter } = chanceShareMetadata(locale, report);
      assert.equal(twitter.card, 'summary_large_image');
      assert.deepEqual(twitter.images, openGraph.images);
      const preview = openGraph.images[0];
      assert.ok('alt' in preview);
      assert.match(preview.alt, /Raphinha/);
      for (const square of [false, true]) {
        const path = chanceImage(locale, filters, square);
        assert.equal(path, '/chance-creation/chart?locale=' + locale + '&' + search + (square ? '&format=square' : ''));
        const href = versionedChart(path, report);
        if (square) assert.match(href, /&format=square&v=[a-f0-9]{16}$/);
        else assert.equal(href, preview.url);
        const image = chartRequest(new Request(SITE_ORIGIN + href));
        assert.ok(image);
        assert.equal(image.searchParams.get('locale'), locale);
        const query = chanceChartQuery(image.searchParams);
        assert.ok(query);
        assert.equal(query.toString(), link.searchParams.toString());
        assert.deepEqual(run(query.toString()).filters, filters);
      }
    }
  }
});

test('map previews distinguish documented chances from shots with verified positions', () => {
  for (const [query, stats] of [
    ['view=map', 'Chances: 380 · Goals: 73 · On the map: 380'],
    ['view=map&player=anthony-gordon', 'Chances: 6 · Goals: 1 · On the map: 6'],
  ]) {
    const { openGraph, twitter } = chanceShareMetadata('en', run(query));
    assert.deepEqual(twitter.images, openGraph.images);
    const [image] = openGraph.images;
    assert.ok('alt' in image && image.alt.includes('Shot map') && image.alt.includes(stats), query);
  }
});

test('finishing previews name the chosen xG model and only count shots from that model', () => {
  for (const [query, stats] of [
    ['view=finishing', 'FotMob · Shots: 371 · Goals: 70 · xG: 66.81'],
    ['view=finishing&player=mikel-oyarzabal', 'FotMob · Shots: 2 · Goals: 0 · xG: 0.22'],
    ['view=finishing&player=nacho', '365Scores · Shots: 1 · Goals: 0 · xG: 0.04'],
    ['view=finishing&team=spain&competition=Friendlies+%28M%29', '365Scores · Shots: 7 · Goals: 3 · xG: 1.55'],
  ]) {
    const { openGraph, twitter } = chanceShareMetadata('en', run(query));
    assert.deepEqual(twitter.images, openGraph.images);
    const [image] = openGraph.images;
    assert.ok('alt' in image && image.alt.includes('Goals vs xG') && image.alt.includes(stats), query);
  }
});

test('malformed, conflicting and empty views never generate a misleading image', () => {
  for (const query of ['locale=en&locale=fr', 'player=', 'player=gavi&player=pedri', 'format=tall', 'goals=999',
    'view=', 'view=map&view=finishing', 'view=map&format=square&format=square']) {
    assert.equal(chanceChartQuery(new URLSearchParams(query)), null);
  }
  for (const report of [run('view=unknown'), run('player=unknown'), run('team=spain&player=raphinha'), run('team=club&competition=WCQ')]) {
    assert.equal(canShareChances(report), false);
    assert.equal(chanceShareMetadata('en', report).openGraph.images[0].url, '/og-image.jpeg');
  }
});

test('a missing map or xG for the selected player cannot share a teammate’s data instead', () => {
  for (const view of ['map', 'finishing']) {
    const unavailable = buildChanceCreationReport(games.filter(g => g.id === 318), { view, player: 'anthony-gordon' });
    assert.ok(unavailable.valid && unavailable.selected?.chances === 1);
    unavailable.shots = unavailable.shots.map(s => s.slug === 'anthony-gordon'
      ? { ...s, model: null, modelUrl: null, x: null, y: null, xg: null } : s);
    for (const report of [unavailable, run('view=' + view + '&player=unknown'),
      run('view=' + view + '&team=club&competition=WCQ')]) {
      assert.equal(canShareChances(report), false);
      const { openGraph, twitter } = chanceShareMetadata('en', report);
      assert.deepEqual(openGraph.images, [{ url: '/og-image.jpeg' }]);
      assert.deepEqual(twitter.images, openGraph.images);
    }
  }
});
