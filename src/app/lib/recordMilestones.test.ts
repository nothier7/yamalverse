import assert from 'node:assert/strict';
import test from 'node:test';
import { recordAge, recordMatchHref, type RecordFixture, type RecordMatch } from './recordMilestones.ts';

test('shows age on the milestone date across a leap year and birthday', () => {
  assert.deepEqual(recordAge('2024-07-09'), { years: 16, days: 362 });
  assert.deepEqual(recordAge('2024-07-13'), { years: 17, days: 0 });
  assert.deepEqual(recordAge('2024-07-14'), { years: 17, days: 1 });
});

test('links only a single fixture with the same date, team, competition, and opponent', () => {
  const fixture: RecordFixture = {
    kind: 'fixture', date: '2024-07-09', team: 'Spain', competition: 'UEFA Euro', opponent: 'France', displayOpponent: 'France',
  };
  const match: RecordMatch = { id: 8, date: '2024-07-09', team: 'Spain', competition: 'UEFA Euro', opponent: 'France' };
  const lookalikes = [
    { ...match, id: 1, date: '2025-06-05' },
    { ...match, id: 2, team: 'Barcelona' },
    { ...match, id: 3, competition: 'UEFA Nations League' },
    { ...match, id: 4, opponent: 'England' },
  ];

  assert.deepEqual([
    recordMatchHref(fixture, [...lookalikes, match]),
    recordMatchHref(fixture, lookalikes),
    recordMatchHref(fixture, [match, { ...match, id: 9 }]),
  ], ['/matches/8', null, null]);
});
