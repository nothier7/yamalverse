import assert from 'node:assert/strict';
import test from 'node:test';
import { archiveCoverage, type CoverageRow } from './archiveCoverage.ts';

const match: CoverageRow = {
  id: 133, opponent: 'Georgia', team: 'Spain', type: 'International', competition: 'UEFA Euro Qualifying',
  date: '2023-09-08', year: 2023, result_score: '7–1', result_outcome: 'W', goals: 1, assists: 0,
  rating: null, minutes: 47, motm: false, take_ons_attempted: 1, take_ons_successful: 0,
  passes_completed: 19, passes_attempted: 24, touches: 0, xg: 0, npxg: 0, xa: 0,
  advanced_stats_source_url: null,
};

test('coverage uses each visible field and counts sourced zeroes but not placeholders', () => {
  const data = archiveCoverage([match, { ...match, id: 209, date: '2024-10-26', rating: '7.0', goals: 0,
    touches: 48, passes_completed: null, fouls_drawn: 0,
    advanced_stats_source_url: 'https://www.sofascore.com/football/match/real-madrid-barcelona/test' }]);
  assert.deepEqual(data, {
    appearances: 2, scoring: 2, rated: 1, awards: 2, passing: 1, touches: 1, dribbling: 2,
    xg: 1, npxg: 1, xa: 2, advanced: 1, foulsDrawn: 1,
    keyPasses: 0, bigChances: 0, duels: 0, penaltiesWon: 0, crosses: 0,
  });
  assert.equal(archiveCoverage([{ ...match, touches: 38 }]).touches, 1);
  assert.equal(archiveCoverage([{ ...match, key_passes: 2 }]).keyPasses, 0);
  assert.equal(archiveCoverage([]).appearances, 0);
});
