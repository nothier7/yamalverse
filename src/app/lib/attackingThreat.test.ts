import assert from 'node:assert/strict';
import test from 'node:test';
import possession from '../../../scripts/backfills/fotmob-possession.json' with { type: 'json' };
import supplements from '../../../scripts/backfills/365scores-final-third-gaps.json' with { type: 'json' };
import { caption, matchSource, sourceLabel } from '../attacking-threat/labels.ts';
import { competitionKey } from './competitionKey.ts';
import { chartOptions, threatGames, threatHref, threatImage, threatReport } from './attackingThreat.ts';
import { siteLanguages } from './siteLanguages.ts';

const fixtures = possession.map(({ id, date, team, opponent, score, competition }) => {
  const year = Number(date.slice(0, 4)) - Number(date.slice(5, 7) < '08');
  return { id, date, team, opponent, result_score: score.replace('-', '–'), competition: competitionKey(competition),
    season: year + '/' + String(year + 1).slice(-2), minutes: null,
    key_passes: null, big_chances_created: null, advanced_stats_source_url: null, shots_total: null };
});
const games = threatGames(fixtures.toReversed());

test('208 possession reports join the exact fixture, including normalized friendly matches', () => {
  assert.deepEqual(games.map(g => g.id), possession.map(g => g.id));
  const report = threatReport(games, {});
  assert.ok(report);
  assert.deepEqual(report.active.overall, { played: 208, covered: 208, total: 1389 });
  assert.deepEqual(report.rows.find(row => row.key === 'third')?.overall, { played: 208, covered: 208, total: 645 });
  assert.deepEqual(report.thirdSources.overall, { fotmob: 181, scores365: 27 });
  assert.equal(report.active.now.total, 60);
  assert.equal(report.active.before.total, 43);
  assert.equal(report.active.change, 17);
  assert.ok(games.every(game => game.source));
  for (const wrong of [{ id: -1 }, { team: 'Spain' }, { opponent: 'Betis B' }, { date: '2023-04-30' },
    { competition: 'Copa del Rey' }, { result_score: '0-4' }]) {
    const [game] = threatGames([{ ...fixtures[0], ...wrong, shots_total: 2 }]);
    assert.equal(game.source, null);
    assert.equal(game.values.box, null);
    assert.equal(game.values.shots, 2);
  }
});

test('only verified missing final-third reports use 365Scores, with independent links for each metric', () => {
  assert.deepEqual(games.filter(g => g.thirdSupplement).map(g => g.id),
    possession.filter(g => g.passes_into_final_third === null).map(g => g.id));
  for (const row of supplements.reports) {
    const game = games.find(g => g.id === row.id);
    const fixture = fixtures.find(f => f.id === row.id);
    assert.ok(game && fixture);
    assert.equal(game.values.third, 0);
    assert.deepEqual(matchSource(game, 'third'), { name: '365Scores', url: row.url });
    for (const metric of ['box', 'dispossessed'] as const) {
      assert.deepEqual(matchSource(game, metric), { name: 'FotMob', url: game.source });
    }
    const [mismatch] = threatGames([{ ...fixture, opponent: 'Wrong team' }]);
    assert.equal(mismatch.values.third, null);
    assert.equal(matchSource(mismatch, 'third'), null);
  }
  assert.deepEqual(matchSource(games[1], 'third'), { name: 'FotMob', url: games[1].source });
});

test('Spain 2026 attributes the selected window separately from the full year', () => {
  const report = threatReport(games, { team: 'international', season: '2026', metric: 'third' });
  assert.ok(report);
  assert.deepEqual(report.active.overall, { played: 15, covered: 15, total: 33 });
  assert.equal(report.active.change, 11);
  assert.deepEqual(report.thirdSources, { overall: { fotmob: 12, scores365: 3 }, sample: { fotmob: 9, scores365: 1 } });
  assert.equal(sourceLabel('third', report.thirdSources.overall), 'FotMob (12) · 365Scores (3)');
  assert.equal(sourceLabel('box', report.thirdSources.overall), 'FotMob');
  for (const lang of siteLanguages) assert.ok(caption(report, lang).includes('FotMob (9) · 365Scores (1)'));
});

test('verified zeroes complete a comparison, but a missing report still blocks it', () => {
  const firstTen = games.slice(0, 10);
  const complete = threatReport(firstTen, { metric: 'third' });
  assert.ok(complete);
  assert.deepEqual(complete.active.before, { played: 5, covered: 5, total: 4 });
  assert.deepEqual(complete.active.now, { played: 5, covered: 5, total: 2 });
  assert.equal(complete.active.change, -2);
  const report = threatReport([{ ...firstTen[0], thirdSupplement: null,
    values: { ...firstTen[0].values, third: null } }, ...firstTen.slice(1)], { metric: 'third' });
  assert.ok(report);
  assert.equal(report.sample[0].id, 128);
  assert.equal(report.sample[0].values.third, null);
  assert.equal(report.sample[0].values.box, 0);
  assert.equal(report.active.change, null);
  assert.equal(threatReport(games.slice(0, 7), {})?.active.change, null);
  assert.equal(threatReport(games, { metric: 'key' })?.active.now.total, null);
  assert.equal(threatReport([], {}), null);
});

test('advanced figures require a valid archive source; explicit zero is distinct from missing', () => {
  const row = { ...fixtures[0], key_passes: 0, big_chances_created: 1 };
  const [bad] = threatGames([row]);
  const [good] = threatGames([{ ...row, advanced_stats_source_url: 'https://www.sofascore.com/football/match/example' }]);
  assert.equal(bad.values.chances, null);
  assert.equal(good.values.key, 0);
  assert.equal(good.values.chances, 1);
});

test('club seasons and international calendar years respect the requested window and scope', () => {
  const club = threatReport(games, { team: 'club', season: '2026-27', window: '10' });
  assert.ok(club);
  assert.equal(club.sample.length, 19);
  assert.equal(club.active.change, null);
  assert.ok(club.sample.every(g => g.team === 'Barcelona' && g.season === '2026-27'));
  const spain = threatReport(games, { team: 'international', season: '2026', window: '10' });
  assert.ok(spain);
  assert.equal(spain.sample.length, 15);
  assert.equal(spain.active.change, null);
  assert.ok(spain.sample.every(g => g.team === 'Spain' && g.date.startsWith('2026')));
  assert.deepEqual(threatReport(games, { team: ['club'], season: '2026', metric: 'bad', window: '99' })?.filters,
    threatReport(games, {})?.filters);
});

test('localized selection, metadata and PNG links preserve filters and reject forged parameters', () => {
  const defaultWindow = threatReport(games, { team: 'club', season: '2026-27', metric: 'shots', window: '5' });
  assert.ok(defaultWindow);
  const shared = new URL(threatHref('en', defaultWindow.filters), 'https://www.yamalverse.com');
  assert.equal(shared.searchParams.has('window'), false);
  assert.deepEqual(threatReport(games, Object.fromEntries(shared.searchParams))?.filters, defaultWindow.filters);
  const report = threatReport(games, { team: 'club', season: '2026-27', metric: 'shots', window: '10' });
  assert.ok(report);
  for (const lang of siteLanguages) {
    const url = new URL(threatHref(lang, report.filters), 'https://www.yamalverse.com');
    assert.ok(url.pathname.startsWith(lang === 'en' ? '/attacking-threat' : '/' + lang + '/'));
    for (const square of [true, false]) {
      const params = chartOptions(new URL(threatImage(lang, report.filters, square), url));
      assert.ok(params);
      assert.equal(params.locale, lang);
      assert.equal(params.square, square);
      assert.deepEqual(threatReport(games, params.query)?.filters, report.filters);
    }
  }
  for (const query of ['locale=xx', 'locale=en&metric=goals', 'locale=en&window=0', 'locale=en&metric=shots&metric=box',
    'locale=en&team=all&total=20', 'locale=en&format=wide', 'locale=en&season=abc']) {
    assert.equal(chartOptions(new URL('https://www.yamalverse.com/attacking-threat/chart?' + query)), null);
  }
});
