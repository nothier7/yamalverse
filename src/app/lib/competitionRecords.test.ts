import assert from 'node:assert/strict';
import test from 'node:test';
import { COMPETITIONS, RECORDS, recordMatches, recordSummary, splitRecords, type RecordMatch } from './competitionRecords.ts';
import { europeanAnalysis, finalsAnalysis } from './insights.ts';

function match(id: number, changes: Partial<RecordMatch> = {}): RecordMatch {
  return {
    id, date: '2026-01-11', team: 'Barcelona', type: 'Club', season: '2025/26', year: 2026,
    competition: 'Champions Lg', round: 'Round of 16', opponent: 'Inter', goals: 1, assists: 0,
    rating: 8, result_score: '2-2', result_outcome: 'W', minutes: 90, ...changes,
  };
}

test('finals are a subset of knockouts, counting both legs, not league or group matches', () => {
  const [finals, knockouts] = RECORDS;
  const rows = [
    match(1, { round: 'Final' }), match(2, { round: 'Group Stage\n' }),
    match(3, { round: 'Final', competition: 'La Liga' }), match(4),
    match(5, { round: 'First Round', competition: 'Copa del Rey' }),
    match(6, { round: 'Quarterfinals' }), match(7, { round: 'Quarter-final' }),
  ];
  assert.deepEqual(recordMatches(finals, rows).map(m => m.id), [1]);
  const selected = recordMatches(knockouts, rows);
  assert.deepEqual(selected.map(m => m.id), [7, 6, 5, 4, 1]);
  assert.deepEqual(splitRecords(selected, 'Stage').map(g => [g.label, g.appearances]),
    [['First round', 1], ['Round of 16', 1], ['Quarter-final', 2], ['Final', 1]]);
});

test('tournament appearances exclude qualifying and the wrong side; Spain years stay separate', () => {
  const wc = COMPETITIONS.find(page => page.slug === 'world-cup');
  assert.ok(wc);
  const international = { type: 'International', team: 'Spain', competition: 'FIFA World Cup' } as const;
  const selected = recordMatches(wc, [
    match(1, { ...international, year: 2022 }), match(2, international),
    match(3, { ...international, competition: 'WCQ' }), match(4, { competition: 'FIFA World Cup' }),
  ]);
  assert.deepEqual(splitRecords(selected, 'Year').map(g => g.label), ['2026', '2022']);
  assert.equal(selected.length, 2);
});

test('shootouts use logged outcomes and unavailable values do not reduce averages', () => {
  const result = recordSummary([match(1), match(2, { rating: null, result_outcome: null, goals: null })]);
  assert.deepEqual(result.results, { wins: 1, draws: 0, losses: 0, unknown: 1 });
  assert.deepEqual(result.ratings, { count: 1, average: 8 });
  assert.equal(result.totals.per90, null);
});

test('one two-assist game is one final with a contribution, missing games are disclosed', () => {
  const report = finalsAnalysis([match(1, { goals: 0, assists: 2 }), match(2, { goals: 0 }), match(3, { goals: null })]);
  assert.equal(report.involved.length, 1);
  assert.equal(report.known, 2);
});

test('European comparison matches seasons and uses minutes, not mean game rates', () => {
  const report = europeanAnalysis([
    match(1), match(2, { minutes: 30, goals: 0 }), match(3, { round: 'League Phase' }),
    match(4, { round: 'Group stage', season: '2023/24' }), match(5, { round: null }),
  ]);
  assert.deepEqual(report.seasons, ['2025/26']);
  assert.equal(report.all[0].appearances, 2);
  assert.equal(report.paired[0].appearances, 1);
  assert.equal(report.paired[1].scoring, 0.75);
  assert.equal(report.excluded, 1);
  assert.equal(europeanAnalysis([]).all[0].scoring, null);
});
