import assert from 'node:assert/strict';
import test from 'node:test';
import { archiveHealth, type ArchiveRow } from './archiveHealth.ts';

const row: ArchiveRow = {
  id: 1, team: 'Spain', type: 'International', competition: 'FIFA World Cup', opponent: 'Uruguay',
  date: '2026-06-26', year: 2026, result_score: '1–0', result_outcome: 'W', minutes: 76,
  assists: 0, goals: 0, rating: null, motm: false, take_ons_successful: 0, take_ons_attempted: 0,
  advanced_stats_source_url: null,
};

test('counts genuine zeros, skips missing ratings and accepts shootouts', () => {
  const report = archiveHealth([row, { ...row, id: 2, date: '2026-03-01', rating: '7.1', result_score: '2-2', motm: null }]);
  assert.equal(report.rated, 1);
  assert.equal(report.scoring, 2);
  assert.equal(report.dribbling, 2);
  assert.equal(report.awards, 1);
  assert.equal(report.latest?.id, 1);
  assert.deepEqual(report.issues, []);
  assert.equal(archiveHealth([]).latest, null);
});

test('rejects negative and fractional counts even if the score is plausible', () => {
  for (const goals of [-1, 0.5]) {
    assert.deepEqual(archiveHealth([{ ...row, goals }]).issues, [{ id: 1, reason: 'Invalid stat count' }]);
  }
});

test('flags reversed scores, duplicate dates, invalid ratings and impossible counts', () => {
  const report = archiveHealth([row, { ...row, id: 2, result_score: '0-1', goals: 1, rating: 0, take_ons_successful: 1 }]);
  assert.deepEqual(report.issues.map(i => i.reason), ['Possible duplicate team/date',
    'Team-first score conflicts with outcome', 'Contributions exceed team goals', 'Invalid take-ons', 'Invalid rating']);
});
