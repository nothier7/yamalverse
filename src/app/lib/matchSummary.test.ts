import assert from 'node:assert/strict';
import test from 'node:test';
import { formatMatchDate, getMatchMetrics, readMatchScore } from './matchSummary.ts';

test('keeps the fixture’s calendar date across display time zones', () => {
  assert.equal(formatMatchDate('2026-12-02', 'full'), '02 Dec 2026');
  assert.equal(formatMatchDate('2026-12-02'), '02 Dec');
});

test('keeps the team’s score first and separates any shootout detail', () => {
  assert.deepEqual(readMatchScore('1-2'), { teamScore: 1, opponentScore: 2 });
  assert.deepEqual(readMatchScore('1–1 (4–3 pens)'), { teamScore: 1, opponentScore: 1 });
  assert.equal(readMatchScore(null), null);
});

test('only describes performance facts present in the match log', () => {
  const match = { goals: 1, assists: 2, minutes: 62, yellow_cards: 1, red_cards: 0 };
  assert.deepEqual(getMatchMetrics(match), [
    { kind: 'goals', count: 1, label: '1 goal' },
    { kind: 'assists', count: 2, label: '2 assists' },
    { kind: 'minutes', count: 62, label: '62 minutes played' },
    { kind: 'yellow_cards', count: 1, label: '1 yellow card' },
  ]);
  assert.deepEqual(getMatchMetrics(match, false).map(({ label }) => label),
    ['1 goal', '2 assists', '62 minutes played']);
  assert.deepEqual(getMatchMetrics({ goals: 1, assists: 2, minutes: 62 }).map(({ label }) => label),
    ['1 goal', '2 assists', '62 minutes played']);
  assert.deepEqual(getMatchMetrics({ ...match, goals: 0, assists: null, minutes: 90, yellow_cards: 0 }),
    [{ kind: 'minutes', count: 90, label: '90 minutes played' }]);
  assert.deepEqual(getMatchMetrics({ ...match, goals: null, assists: null, minutes: null, yellow_cards: null }), []);
});
