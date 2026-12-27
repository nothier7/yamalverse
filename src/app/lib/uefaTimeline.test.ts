import test from 'node:test';
import assert from 'node:assert/strict';
import rows from '../../../scripts/backfills/uefa-match-stats.json' with { type: 'json' };
import { uefaRuns } from './uefaRuns.ts';
import { chartUrl, gameLabels, metricText, readChartQuery, timelineSelection } from './uefaTimeline.ts';
import type { RecordMatch } from './competitionRecords.ts';

const fixtures: RecordMatch[] = rows.map(({ id, team, date, competition, opponent, score }) => {
  const year = Number(date.slice(0, 4));
  const start = date.slice(5, 7) >= '07' ? year : year - 1;
  return { id, team, date, competition, opponent, result_score: score.replace('-', '–'),
    result_outcome: id === 192 ? 'W' : null, type: team === 'Spain' ? 'International' : 'Club',
    season: team === 'Spain' ? null : start + '/' + String(start + 1).slice(-2), year,
    round: id === 192 ? 'Final' : id === 246 || id === 248 ? 'Semi-finals' : null,
    minutes: null, goals: null, assists: null, rating: null };
});

test('UEFA runs separate club seasons, exclude qualifiers, and retain both Inter legs', () => {
  const runs = uefaRuns('champions-league', fixtures.toReversed());
  assert.deepEqual(runs.map(r => [r.label, r.games.length]), [
    ['2026/27', 4], ['2025/26', 10], ['2024/25', 13], ['2023/24', 10],
  ]);
  const selected = timelineSelection(runs, new URLSearchParams('fixture=246&metric=distance'));
  assert.ok(selected);
  assert.equal(selected.run.label, '2024/25');
  assert.deepEqual(selected.run.games.slice(-2).map(g => g.report?.thirds?.box), [23, 19]);
  assert.deepEqual(selected.game.report?.attack, { shots: 6, onTarget: 3, dribbles: { successful: 10, attempted: 13 } });
  assert.equal(metricText(selected.values[selected.index], 'distance', 'es', true), '9,78 km');
  const porto = timelineSelection(runs, new URLSearchParams('fixture=151'));
  assert.ok(porto);
  assert.equal(porto.heights[porto.index], null);
  assert.equal(porto.peak, null);
  assert.equal(porto.game.report?.sprints, 3);
  assert.equal(timelineSelection(runs, new URLSearchParams('split=Season&group=2025/26'))?.run.label, '2025/26');
  assert.equal(timelineSelection([], new URLSearchParams()), null);
});

test('EURO includes only seven finals-tournament appearances and omits disputed pass lengths', () => {
  const runs = uefaRuns('euros', fixtures);
  const view = timelineSelection(runs, new URLSearchParams('metric=speed'));
  assert.ok(view);
  assert.equal(runs.length, 1);
  assert.equal(view.run.label, '2024');
  assert.equal(view.game.wonTitle, true);
  assert.equal(gameLabels(view.game, 'es').opponent, 'Inglaterra');
  assert.deepEqual(view.values, [31.6, 30.3, 29.5, 30.4, 31.5, 32.1, 33.3]);
  const france = view.run.games.find(g => g.match.id === 191);
  assert.equal(france?.report?.lengths, undefined);
  assert.deepEqual(france?.report?.passing, { completed: 24, attempted: 31, received: 34 });
  assert.deepEqual(view.run.games[2].report?.lengths?.long, { completed: 0, attempted: 0 });
  const mismatched = uefaRuns('euros', [{ ...view.game.match, result_score: '0-5' }]);
  assert.equal(mismatched[0].games[0].report, null);
  const fallback = timelineSelection(runs, new URLSearchParams('fixture=151&metric=forged'));
  assert.equal(fallback?.game.match.id, 192);
  assert.equal(fallback?.metric, 'rating');
});

test('UEFA poster parameters retain the metric and match, never unverified scores or tracking', () => {
  const params = new URLSearchParams('fixture=192&metric=sprints&score=0-99&utm_source=shared');
  const chart = new URL(chartUrl('euros', 'es', params, true), 'https://www.yamalverse.com');
  assert.equal(chart.search, '?competition=euros&locale=es&fixture=192&metric=sprints&format=square');
  assert.deepEqual(readChartQuery(chart.searchParams), { locale: 'es', tournament: 'euros', fixture: '192', square: true });
  for (const addition of ['&locale=en', '&fixture=0', '&metric=goals', '&score=ah', '&format=tall', '&competition=euros']) {
    assert.equal(readChartQuery(new URLSearchParams('competition=champions-league&locale=en' + addition)), null);
  }
});
