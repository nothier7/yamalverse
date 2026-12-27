import assert from 'node:assert/strict';
import test from 'node:test';
import { seasonPresentation } from '../big-games/seasonText.ts';
import { siteLanguages } from './siteLanguages.ts';
import { bigGameSeasons, bigGameSeasonQuery, readSeasonPreview } from './bigGameSeasons.ts';
import { bigGameReport } from './bigGameReport.ts';
import type { BigGameEntry, BigGameMatch } from './bigGames.ts';

function game(id: number, season: string, rank: number | null, changes: Partial<BigGameMatch> = {}): BigGameEntry {
  return {
    match: {
      id, season, date: season.slice(0, 4) + '-09-0' + id, type: 'Club', team: 'Barcelona',
      opponent: 'Real Madrid', competition: 'Champions Lg', year: 2025, round: null,
      minutes: 90, result_score: '2-1', goals: 1, assists: 0, rating: 8, ...changes,
    },
    knockout: changes.round ?? null,
    rank: rank === null ? null : { system: 'UEFA', rank, edition: '2024/25', source: 'https://www.uefa.com/' },
  };
}

const games = [
  game(6, '2025/26', 1, { type: 'International', team: 'Spain', opponent: 'France' }),
  game(5, '2024/25', 1, { goals: 3 }),
  game(3, '2025/26', 2, { round: 'Final', minutes: 45, rating: null }),
  game(2, '2025/26', 14, { opponent: 'PSG' }),
  game(1, '2024/25', null, { round: 'Final', goals: 0, assists: 1 }),
  game(4, '2024/25', 14, { minutes: 0, rating: null }),
  game(7, '2023/24', null),
];
function comparison(query = '') {
  const params = new URLSearchParams(query);
  return bigGameSeasons(games, bigGameReport(games, params, 'en'), params, 'en');
}

test('aligns the earliest qualifying club appearances, counts a ranked final once and excludes missing ratings', () => {
  const equal = comparison();
  assert.ok(equal);
  assert.equal(equal.expanded, false);
  assert.equal(equal.sample, 'equal');
  assert.deepEqual(equal.sides.map(s => [s.name, s.available, s.totals.appearances, s.totals.goals, s.totals.assists]),
    [['2025/26', 1, 1, 1, 0], ['2024/25', 2, 1, 0, 1]]);
  assert.equal(equal.sides[0].selected.rating.value, null);
  assert.equal(equal.sides[0].selected.ga.value, 2);
  assert.equal(equal.sides[1].selected.ga.value, 1);
  assert.deepEqual(equal.sides.map(s => s.fixtures.map(game => game.id)), [[3], [1]]);
  const full = comparison('top=15&sample=all');
  assert.deepEqual(full?.sides.map(s => [s.available, s.totals.appearances, s.selected.ga.count]), [[2, 2, 2], [3, 3, 2]]);
  assert.equal(full?.sides[1].selected.rating.count, 2);
  assert.deepEqual(full?.sides[1].fixtures.map(g => g.id), [1, 4, 5]);
});

test('the localized graphic and URLs agree on the first games, per-90 and missing rating coverage', () => {
  const params = new URLSearchParams('season=2025/26&against=2024/25&sample=equal');
  for (const locale of siteLanguages) {
    const model = bigGameSeasons(games, bigGameReport(games, params, locale), params, locale);
    assert.ok(model?.comparable);
    const panel = seasonPresentation(model, locale);
    const rating = panel.rows.find(r => r.metric === 'rating');
    assert.equal(rating?.a.display, '–');
    assert.equal(rating?.a.coverage, '0/1');
    assert.equal(panel.rows.find(r => r.metric === 'ga')?.a.display, locale === 'en' ? '2.00' : '2,00');
    assert.ok(panel.caption.includes(panel.sample));
    assert.equal(readSeasonPreview(new URL(model.image, model.url).searchParams)?.locale, locale);
  }
});

test('round, ranking, opponent and period retain their original meanings on both sides', () => {
  const knockout = comparison('period=season:2024/25&against=2025/26&view=knockout&round=finals&q=madrid');
  assert.deepEqual(knockout?.sides.map(s => [s.name, s.available]), [['2024/25', 1], ['2025/26', 1]]);
  const ranked = comparison('view=ranked&round=finals');
  assert.deepEqual(ranked?.sides.map(s => s.available), [1, 0]);
  assert.equal(ranked?.comparable, false);
  assert.equal(comparison('team=international'), null);
  assert.equal(comparison('period=year:2025'), null);
  assert.equal(comparison('season=bogus&against=2025/26')?.expanded, false);
  assert.equal(comparison('season=2024/25&against=2024/25')?.expanded, false);
  assert.equal(comparison('q=unknown')?.comparable, false);
});

test('shared season URL reproduces both samples and validates the localized preview independently', () => {
  const q = bigGameSeasonQuery({ season: '2024/25', against: '2025/26', sample: 'equal',
    view: 'ranked', top: '15', q: 'madrid', page: '2', utm_source: 'test' });
  const model = comparison(q);
  assert.ok(model?.comparable && model.expanded);
  const link = new URL(model.url);
  assert.equal(link.hash, '#big-game-seasons');
  assert.equal(link.searchParams.get('utm_source'), 'statcard');
  assert.equal(link.searchParams.has('page'), false);
  assert.deepEqual(comparison(link.search)?.sides, model.sides);
  const params = new URL(model.image, link).searchParams;
  assert.equal(readSeasonPreview(params)?.locale, 'en');
  for (const value of ['season=2025/26', 'sample=all', 'goals=999', 'page=1', 'team=international', 'top=10']) {
    assert.equal(readSeasonPreview(new URLSearchParams(params + '&' + value)), null);
  }
});
