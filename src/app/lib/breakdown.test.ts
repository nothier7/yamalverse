import assert from 'node:assert/strict';
import test from 'node:test';
import { matchBreakdown, successRate } from './breakdown.ts';
import type { MatchDetail } from './queries/getMatchDetail';
import { siteLanguages } from './siteLanguages.ts';

const fixture: MatchDetail = {
  id: 425, date: '2025-08-19', season: '2025/26', year: 2025, type: 'Club', team: 'Barcelona',
  competition: 'La Liga', opponent: 'Girona', result_score: '1-0', result_outcome: 'W', location: 'Home',
  round: null, goals: 0, assists: 0, minutes: 90, rating: 7.5, position: 'RW', motm: false, start: true,
  shots_total: 4, shots_on_target: 0, penalty_attempts: 0, penalty_goals: 0, xg: 0.25, npxg: 0.25, xa: 0,
  touches: 51, passes_completed: 23, passes_attempted: 25, pass_completion_pct: 92,
  progressive_passes: 4, progressive_carries: 5, pitchapi_match_id: null,
  pitchapi_progressive_passes: null, pitchapi_progressive_carries: null,
  take_ons_successful: 2, take_ons_attempted: 6, tackles: 1, interceptions: 0, blocks: 0,
  yellow_cards: 0, red_cards: 0, key_passes: 0, crosses_completed: 2, duels_won: 3, duels_attempted: 8,
  advanced_stats_source_url: 'https://www.sofascore.com/football/match/girona-barcelona/abc#id:100',
};

test('the same verified facts and denominators are available across languages', () => {
  for (const lang of siteLanguages) {
    const { sections } = matchBreakdown(fixture, lang);
    assert.deepEqual(sections.map(s => [s.key, s.lead.value, successRate(s.lead)]), [
      ['shooting', 0, 0], ['creation', 0, null], ['passing', 23, 23 / 25],
      ['possession', 2, 2 / 6], ['defense', 1, null],
    ]);
    assert.ok(sections.every(s => s.title && s.lead.label && s.rows.every(r => r.label)));
    const crosses = sections[1].rows.find(row => row.value === 2);
    assert.ok(crosses);
    assert.equal(successRate(crosses), null);
    assert.ok(sections[3].rows.some(row => successRate(row) === 3 / 8));
  }
});

test('missing or invalid evidence cannot introduce key passes, crosses or duels', () => {
  for (const advanced_stats_source_url of [undefined, 'https://example.com/football/match/test']) {
    const { sections } = matchBreakdown({ ...fixture, advanced_stats_source_url }, 'en');
    assert.ok(!sections.some(s => s.key === 'creation'));
    const duels = sections.flatMap(s => s.rows).find(row => row.label === 'Duels won');
    assert.equal(duels?.value, null);
    assert.equal(duels?.total, undefined);
  }
});

test('no attempts, missing counts and impossible ratios do not draw a success bar', () => {
  const label = 'Dribbles';
  for (const [value, total] of [[0, 0], [null, 2], [3, null], [4, 3], [-1, 1], [1, Infinity], [1.5, 3]]) {
    assert.equal(successRate({ label, value, total }), null);
  }
  const { sections } = matchBreakdown({ ...fixture, passes_completed: 0, passes_attempted: 0, pass_completion_pct: 0 }, 'en');
  const passes = sections.find(s => s.key === 'passing');
  assert.equal(passes?.lead.value, 0);
  assert.equal(passes?.rows.find(row => row.percent)?.value, null);
});

test('reviewed zeroes stay missing without borrowing values across providers', () => {
  const { stats, fotmob, sections } = matchBreakdown({
    ...fixture, id: 279, xg: 0, npxg: 0, progressive_passes: 0, pitchapi_match_id: 'example',
    pitchapi_progressive_passes: 7, pitchapi_progressive_carries: 4, fotmob_xg: 0.14,
    expected_source_url: 'https://www.fotmob.com/match/123?player=1467236',
  }, 'en');
  assert.equal(stats.xg, null);
  assert.equal(fotmob?.xg, 0.14);
  const rows = sections.flatMap(s => s.rows);
  assert.equal(rows.find(r => r.label === 'Progressive passes · Archive')?.value, null);
  assert.equal(rows.find(r => r.label === 'Progressive passes · PitchAPI')?.value, 7);
  assert.equal(rows.find(r => r.label === 'Blocks')?.value, null);
});

test('sparse matches omit empty groups and preserve attempts even when completions are missing', () => {
  const { sections } = matchBreakdown({
    ...fixture, shots_on_target: null, shots_total: null, penalty_goals: null, penalty_attempts: null,
    progressive_passes: null, progressive_carries: null, passes_completed: null, pass_completion_pct: null,
  }, 'en');
  assert.ok(!sections.some(s => s.key === 'shooting'));
  const passes = sections.find(s => s.key === 'passing');
  assert.ok(passes);
  assert.equal(passes.lead.value, null);
  assert.equal(passes.lead.total, 25);
  assert.equal(successRate(passes.lead), null);
});
