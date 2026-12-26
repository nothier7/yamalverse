import test from 'node:test';
import assert from 'node:assert/strict';
import { formToMatch, readDesign, selectCard, studioImage, studioQuery } from './studio.ts';
import { studioMetrics } from './studioMetrics.ts';
import { siteLanguages } from './siteLanguages.ts';
import type { MatchDetail } from './queries/getMatchDetail';

const row: MatchDetail = {
  id: 133, date: '2023-09-01', team: 'Barcelona', opponent: 'Villarreal', result_score: '2-1',
  rating: '8', goals: 0, assists: 1, minutes: 70, shots_total: 4, shots_on_target: 0,
  passes_attempted: 20, passes_completed: 17, pass_completion_pct: 85, tackles: 1,
  interceptions: null, blocks: null, touches: 0, take_ons_attempted: 3, take_ons_successful: 1,
  key_passes: 2, fouls_drawn: 0, advanced_stats_source_url: 'https://www.sofascore.com/football/match/a/b',
  season: null, year: null, type: 'Club', round: null, competition: null, location: null, result_outcome: null,
  yellow_cards: null, red_cards: null, penalty_goals: null, penalty_attempts: null, position: null, motm: null,
  start: null, xg: null, npxg: null, xa: null, progressive_passes: null, progressive_carries: null,
  pitchapi_match_id: null, pitchapi_progressive_carries: null, pitchapi_progressive_passes: null,
  fotmob_xg: null, fotmob_xa: null, fotmob_npxg: null, expected_source_url: null,
};

test('stat cards preserve explicit zeros and withhold missing or unverified numbers', () => {
  for (const locale of siteLanguages) {
    const metrics = studioMetrics(row, locale);
    assert.equal(metrics.find(m => m.key === 'fouls')?.value, '0');
    assert.equal(metrics.find(m => m.key === 'target')?.value, '0');
    assert.equal(metrics.find(m => m.key === 'dribbles')?.value, '1/3');
    assert.equal(metrics.find(m => m.key === 'accuracy')?.value, '85%');
    assert.ok(!metrics.some(m => m.key === 'touches' || m.key === 'interceptions'));
    assert.ok(!studioMetrics({ ...row, advanced_stats_source_url: null }, locale).some(m => m.key === 'key'));
    const selection = selectCard({ stats: 'target.goals.key.dribbles', format: 'story', style: 'club' }, metrics);
    const params = studioQuery(row.id, selection);
    assert.deepEqual(selectCard(Object.fromEntries(params), metrics), selection);
    const url = new URL(studioImage(133, locale, selection, 'preview'), 'https://example.org');
    assert.equal(url.pathname, '/cards/match/133/' + locale + '-preview.png');
    assert.deepEqual(readDesign(url.searchParams), { style: 'club', stats: 'target.goals.key.dribbles' });
  }
});

test('a changed fixture fills missing slots without duplicates or accepting arbitrary fields', () => {
  const metrics = studioMetrics(row, 'en');
  assert.deepEqual(selectCard({ stats: 'touches.key.key.bad', format: 'preview', style: ['ink'] }, metrics),
    { stats: ['key', 'goals', 'assists', 'minutes'], format: 'square', style: 'ink' });
  assert.equal(selectCard({ style: 'paper' }, metrics).style, 'paper');
  for (const value of ['style=ink', 'style=ink&stats=fake', 'style=x&stats=goals', 'style=club&stats=goals.goals',
    'style=club&stats=goals&goals=100', 'style=ink&stats=goals.minutes.assists.dribbles.key']) {
    assert.equal(readDesign(new URLSearchParams(value)), null);
  }
});

test('the form plot is anchored at the match, never fills gaps or includes future games', () => {
  const rows = Array.from({ length: 16 }, (_, i) => ({ id: 80 - i, rating: i === 10 ? null : '7.4' }));
  assert.deepEqual(formToMatch(rows, { id: 68, rating: '8.4' }), [7.4, 7.4, 7.4, 7.4, 7.4, 7.4, 7.4, null, 7.4, 8.4]);
  assert.deepEqual(formToMatch(rows, rows[0]), [7.4]);
  assert.deepEqual(formToMatch(rows, { id: 92, rating: null }), [null]);
});
