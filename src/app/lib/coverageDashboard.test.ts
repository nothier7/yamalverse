import assert from 'node:assert/strict';
import test from 'node:test';
import { coverageDashboard, coverageHref } from './coverageDashboard.ts';
import type { DashboardRow } from './queries/getMatchLog';

const match: DashboardRow = {
  id: 133, opponent: 'Georgia', team: 'Spain', type: 'International', competition: 'UEFA Euro Qualifying',
  date: '2023-09-08', year: 2023, result_score: '7–1', result_outcome: 'W', goals: 1, assists: 0,
  rating: null, minutes: 47, motm: false, take_ons_attempted: 1, take_ons_successful: 0,
  passes_completed: 19, passes_attempted: 24, touches: 0, xg: 0, npxg: 0, xa: 0,
  ball_recoveries: 0, blocks: 0, advanced_stats_source_url: null,
  season: null, round: null, location: 'Away', yellow_cards: 0, red_cards: 0,
  shots_total: 1, shots_on_target: 1, penalty_goals: 0, penalty_attempts: 0,
  tackles: 0, interceptions: null, progressive_passes: 1, progressive_carries: 0,
  pitchapi_match_id: '123', pitchapi_progressive_passes: 0, pitchapi_progressive_carries: 1,
};

test('dashboard separates reported zeroes, incomplete pairs, unverified fields and independent sources', () => {
  const { measures } = coverageDashboard([{
    ...match, duels_won: 1, crosses_completed: 0, crosses_attempted: 0,
    advanced_stats_source_url: 'https://www.sofascore.com/football/match/georgia-spain/fixture',
    expected_source_url: 'https://www.fotmob.com/match/123?player=1467236', fotmob_xg: 0,
  }], new URLSearchParams());
  assert.equal(measures.size, 26);
  for (const key of ['tackles', 'crossPairs', 'ballRecoveries', 'archivePairs', 'pitchPairs', 'progression', 'fotmobXg'] as const) {
    assert.equal(measures.get(key)?.count, 1, key);
  }
  for (const key of ['blocks', 'interceptions', 'duelPairs', 'touches', 'xg', 'fotmobXa', 'fotmobNpxg'] as const) {
    assert.equal(measures.get(key)?.count, 0, key);
  }
});

test('latest observations and gaps use the filtered fixtures in reverse date order', () => {
  const games = [1, 4, 2, 5, 3].map(id => ({
    ...match, id, date: '2023-09-0' + id, interceptions: id === 3 ? 0 : null,
  }));
  const report = coverageDashboard([...games, {
    ...match, id: 6, team: 'Barcelona', type: 'Club', season: '2023/24', competition: 'La Liga',
  }], new URLSearchParams('period=year:2023&competition=UEFA+Euro+Qualifying'));
  assert.equal(report.total, 5);
  assert.equal(report.latest?.id, 5);
  assert.equal(report.measures.get('interceptions')?.latest?.id, 3);
  assert.deepEqual(report.measures.get('interceptions')?.gaps.map(row => row.id), [5, 4, 2]);
  assert.equal(coverageHref('es', report.filters), '/es/cobertura?team=international&period=year%3A2023&competition=UEFA+Euro+Qualifying');
  assert.equal(coverageDashboard([], new URLSearchParams()).complete, 0);
});
