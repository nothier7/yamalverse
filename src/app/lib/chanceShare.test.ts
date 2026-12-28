import assert from 'node:assert/strict';
import test from 'node:test';
import ledger from '../../../scripts/backfills/score-sequences.json' with { type: 'json' };
import reviewed from '../../../docs/backfills/expected-review.json' with { type: 'json' };
import evidence from '../../../scripts/backfills/recipient-big-chances.json' with { type: 'json' };
import { buildChanceCreationReport, chanceCreationPath, chanceSorts } from './chanceCreation.ts';
import { canShareChances, chanceChartQuery, chanceImage, chanceLeaders, chanceShareMetadata, chanceShareUrl } from './chanceShare.ts';
import { chartRequest, versionedChart } from './chartCache.ts';
import { arrivalAction } from './engagement.ts';
import { languageHref } from './locale.ts';
import { localizedPath, siteLanguages } from './siteLanguages.ts';
import { SITE_ORIGIN } from './siteOrigin.ts';
import { analyzeAssists } from './assistAnatomy.ts';
import { assistFlow } from '../chance-creation/assistFlow.ts';
import { graphicPath, studioGraphic } from './chanceStudio.ts';

// Exercise matching logged totals using only published creator counts; missing counts stay unknown.
const counts = new Map(evidence.reports.map(r => [r.id, r.creator]));
const games = ledger.reports.map(r => {
  const start = Number(r.date.slice(0, 4)) - Number(r.date.slice(5, 7) < '08');
  return {
    id: r.id, date: r.date, team: r.team, opponent: r.opponent, result_score: r.score.replace('-', '–'),
    competition: r.competition, season: start + '/' + String(start + 1).slice(2),
    big_chances_created: counts.get(r.id) ?? null,
    goals: r.goals.filter(g => g.role === 'goal').length, assists: r.goals.filter(g => g.role === 'assist').length,
  };
});
const run = (query = '') => buildChanceCreationReport(games, Object.fromEntries(new URLSearchParams(query)));

test('assist ribbons conserve each recorded goal and narrow the evidence at both ends', () => {
  const { shots, anatomy } = run('view=assists');
  assert.ok(anatomy);
  const { events } = anatomy;
  assert.equal(new Set(events.map(e => e.key)).size, 73);
  assert.equal(events.length, 73);
  assert.ok(events.every(e => e.outcome === 'goals'));
  assert.deepEqual(analyzeAssists([...shots].reverse(), {}).events.reverse(), events);
  assert.deepEqual(anatomy.counts.map(row => row.count), [44, 16, 12, 1, 0]);
  const { pass, finish } = { pass: 'cross', finish: 'header' } as const;
  const { left, right, ribbons } = assistFlow(anatomy, { pass, finish });
  assert.deepEqual(left.map(r => r.count), [26, 21, 8, 17, 1]);
  assert.deepEqual(right.map(r => r.count), [33, 25, 15]);
  for (const row of left) assert.equal(row.count, ribbons.reduce((n, r) => n + (r.from === row.key ? r.count : 0), 0));
  for (const row of right) assert.equal(row.count, ribbons.reduce((n, r) => n + (r.to === row.key ? r.count : 0), 0));
  const filtered = run('view=assists&pass=cross&finish=header').anatomy;
  assert.ok(filtered?.selected.length);
  assert.deepEqual(filtered.selected, events.filter(e => e.pass === pass && e.finish === finish));
  assert.deepEqual(ribbons.filter(r => r.active).map(r => r.count), [filtered.selected.length]);
  const [absent, noMap] = analyzeAssists([{ ...events[0], key: 'unknown' }, { ...filtered.selected[0], model: null }], {}).events;
  assert.deepEqual([absent.pass, absent.finish, absent.phase], ['unknown', 'unmapped', 'unclassified']);
  assert.deepEqual([noMap.pass, noMap.finish], ['cross', 'unmapped']);
});

test('report and Studio links preserve scoped filters in every language and PNG format', () => {
  for (const query of ['view=keepers&keeper=389050', 'view=scatter&player=raphinha&minimum=10', 'view=assists&pass=cross&finish=header',
    'view=network&player=raphinha', 'view=zones&team=spain']) {
    const report = run(query);
    assert.ok(canShareChances(report), query);
    for (const locale of siteLanguages) {
      const path = localizedPath('/chance-creation', locale);
      assert.ok(path);
      assert.equal(languageHref(path, new URL(chanceShareUrl('en', report.filters)).searchParams), path + '?' + query);
      const meta = chanceShareMetadata(locale, report);
      assert.deepEqual(meta.twitter.images, meta.openGraph.images);
      const studio = graphicPath(locale, report.filters);
      assert.ok(studio);
      const project = studioGraphic(games, Object.fromEntries(new URL(studio, SITE_ORIGIN).searchParams));
      assert.ok(project);
      assert.equal(project.report, path + '?' + query);
      assert.equal(project.share, chanceShareUrl(locale, report.filters));
      assert.equal(project.wide, meta.openGraph.images[0].url);
      assert.equal(project.square, versionedChart(chanceImage(locale, report.filters, true), report));
      assert.ok(project.languages.every(link => link.href?.includes('locale=' + link.lang)));
      assert.ok(!JSON.stringify(project).includes('sourceUrl'));
      for (const square of [false, true]) {
        const png = chanceImage(locale, report.filters, square);
        const url = new URL(png, SITE_ORIGIN);
        assert.equal(chanceChartQuery(url.searchParams)?.toString(), query);
        if (!square) assert.equal(versionedChart(png, report), meta.openGraph.images[0].url);
      }
    }
  }
  for (const invalid of ['view=keepers&keeper=0001', 'view=keepers&keeper=999999999', 'view=assists&pass=long',
    'view=map&pass=cross', 'view=scatter&minimum=05', 'view=scatter&minimum=10&player=marc-pubill',
    'view=assists&finish=unmapped', 'view=assists&minimum=10', 'view=scatter&keeper=389050']) {
    assert.equal(canShareChances(run(invalid)), false, invalid);
  }
});

test('Studio uses matched xA for Yamal, shot xG for the selected teammate, and no invented values', () => {
  const evidence = new Map(reviewed.map(r => [r.id, r]));
  const rows = games.map(g => {
    const r = evidence.get(g.id);
    return { ...g, fotmob_xa: r?.fotmob?.xa, expected_source_url: r?.url };
  });
  assert.equal(studioGraphic(games, { graphic: 'expected' }), null);
  for (const player of ['', 'raphinha']) {
    const report = buildChanceCreationReport(rows, { view: 'expected', player: player || undefined });
    assert.equal(report.expected?.kind, player ? 'xg' : 'xa');
    for (const locale of siteLanguages) {
      const project = studioGraphic(rows, { graphic:'expected', locale, ...(player && {player}) });
      assert.ok(project);
      assert.equal(project.wide, chanceShareMetadata(locale, report).openGraph.images[0].url);
      assert.equal(project.report, chanceCreationPath(locale, report.filters));
      assert.equal(project.square, versionedChart(chanceImage(locale, report.filters, true),report));
      assert.ok(project.alt.includes(player ? 'xG' : 'xA'));
    }
  }
});

test('Studio never substitutes a different chart or leaks arbitrary parameters into a graphic', () => {
  const graphic = studioGraphic(games, { graphic: 'zones', player: 'nacho' });
  assert.ok(graphic);
  assert.equal(graphic.choices.find(c => c.key === 'network')?.href, null);
  assert.ok(graphic.choices.find(c => c.key === 'zones')?.href?.includes('player=nacho'));
  for (const query of [{ graphic: 'network', player: 'nacho' }, { graphic: 'network', keeper: '123' },
    { graphic: 'assists', pass: 'bad' }, { graphic: ['zones', 'scatter'] }, { graphic: 'zones', locale: 'XX' },
    { graphic: 'keepers', keeper: '999999999' }, { graphic: 'zones', logo: 'secret' }, { graphic: 'unrelated' }]) {
    assert.equal(studioGraphic(games, query), null);
  }
});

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
    'view=quality&' + scope + '&sort=goals',
    'view=big&' + scope + '&sort=goals',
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
      for (const target of siteLanguages) {
        const path = localizedPath('/chance-creation', target);
        assert.ok(path);
        assert.equal(languageHref(path, link.searchParams), path + '?' + search);
      }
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
      if (filters.view === 'quality') {
        const expected = {
          en: 'Matches: 27 · Shots: 7 · Goals: 1 · xG: 1.05 · xG/shot: 0.15',
          es: 'Partidos: 27 · Tiros: 7 · Goles: 1 · xG: 1,05 · xG/tiro: 0,15',
          fr: 'Matchs: 27 · Tirs: 7 · Buts: 1 · xG: 1,05 · xG/tir: 0,15',
          pt: 'Jogos: 27 · Chutes: 7 · Gols: 1 · xG: 1,05 · xG/chute: 0,15',
          ca: 'Partits: 27 · Xuts: 7 · Gols: 1 · xG: 1,05 · xG/xut: 0,15',
        };
        assert.ok(preview.alt.endsWith('FotMob · ' + expected[locale]), preview.alt);
      }
      if (filters.view === 'big') {
        const expected = {
          en: 'Big chances missed: 2 · Matches included: 5',
          es: 'Ocasiones claras falladas: 2 · Partidos incluidos: 5',
          fr: 'Grosses occasions ratées: 2 · Matchs retenus: 5',
          pt: 'Grandes chances perdidas: 2 · Jogos incluídos: 5',
          ca: 'Ocasions clares fallades: 2 · Partits inclosos: 5',
        };
        assert.ok(preview.alt.endsWith(expected[locale]), preview.alt);
      }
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

test('trend previews use complete appearances from one provider; big chances distinguish bounds from exact zeroes', () => {
  const match = games.filter(g => g.id === 209);
  for (const [report, expected] of [
    [run('view=quality'), 'FotMob · Matches: 194 · Shots: 363 · Goals: 66 · xG: 64.89 · xG/shot: 0.18'],
    [run('view=quality&player=nacho'), '365Scores · Matches: 9 · Shots: 1 · Goals: 0 · xG: 0.04 · xG/shot: 0.04'],
    [run('view=big'), 'Big chances missed: 84–94 · Matches included: 99'],
    [buildChanceCreationReport(match, { view: 'big', player: 'robert-lewandowski' }), 'Big chances missed: 1 · Matches included: 1'],
    [buildChanceCreationReport(match, { view: 'big', player: 'raphinha' }), 'Big chances missed: 0 · Matches included: 1'],
  ] as const) {
    const [image] = chanceShareMetadata('en', report).openGraph.images;
    assert.ok('alt' in image && image.alt.endsWith(expected), expected);
  }
});

test('gaps, missing counts and invalid selections hide cards instead of sharing another player or view', () => {
  const missing = run('view=big&player=nacho');
  assert.ok(missing.valid && missing.selected && missing.big?.games.length === 0);
  for (const view of ['quality', 'big']) {
    const partial = buildChanceCreationReport(games.filter(g => g.id === 325), { view, player: 'raphinha' });
    assert.ok(partial.valid && partial.selected && partial.gaps.length === 1);
    for (const report of [null, missing, partial, run('view=' + view + '&player=unknown'),
      run('view=' + view + '&team=spain&player=raphinha'), run('view=' + view + '&team=club&competition=WCQ')]) {
      if (report) assert.equal(canShareChances(report), false);
      for (const locale of siteLanguages) {
        const { openGraph, twitter } = chanceShareMetadata(locale, report);
        assert.deepEqual(openGraph.images, [{ url: '/og-image.jpeg' }]);
        assert.deepEqual(twitter.images, openGraph.images);
      }
    }
  }
});

test('malformed, conflicting and empty views never generate a misleading image', () => {
  for (const query of ['locale=en&locale=fr', 'player=', 'player=gavi&player=pedri', 'format=tall', 'goals=999',
    'view=', 'view=map&view=finishing', 'view=quality&view=big', 'view=map&format=square&format=square']) {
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
