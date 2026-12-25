import assert from 'node:assert/strict';
import test from 'node:test';
import type { RecordMatch } from './competitionRecords';
import { buildMilestoneCountdown } from './milestoneCountdown.ts';
import { buildSeasonArchive, seasonSlug } from './seasonArchive.ts';

const barca: RecordMatch = {
  id: 1, date: '2025-11-01', year: 2025, season: '2025/26', team: 'Barcelona', type: 'Club',
  opponent: 'Betis', competition: 'La Liga', minutes: 90, goals: 1, assists: 0,
  rating: null, result_score: '1-0', result_outcome: 'W', round: null,
};
const spain: RecordMatch = {
  ...barca, id: 2, date: '2025-11-10', team: 'Spain', type: 'International', opponent: 'France',
  competition: 'Friendlies (M)', goals: 0, assists: 1,
};

test('club seasons cross January; Spain calendar years cross club seasons instead', () => {
  const matches = [
    barca, spain,
    { ...barca, id: 3, year: 2026, date: '2026-02-15', goals: 2, assists: 1 },
    { ...barca, id: 4, date: '2025-01-05', season: '2024/25' },
    { ...spain, id: 5, date: '2025-03-01', season: '2024/25' },
    { ...spain, id: 6, year: 2026, date: '2026-03-14', season: null },
  ];
  const periods = buildSeasonArchive(matches);
  assert.deepEqual(periods.map(p => [p.slug, p.team, p.label, p.matches.map(m => m.id)]), [
    ['2025-26', 'Barcelona', '2025/26', [3, 1]],
    ['2024-25', 'Barcelona', '2024/25', [4]],
    ['spain-2026', 'Spain', '2026', [6]],
    ['spain-2025', 'Spain', '2025', [2, 5]],
  ]);
  for (const period of periods) {
    for (const match of period.matches) assert.equal(seasonSlug(match), period.slug);
  }
  assert.equal(periods[0].totals.contributions, 4);
  assert.equal(periods[3].totals.per90, 1);
  assert.equal(matches[0].id, 1);
});

test('malformed periods and unknown teams generate no pages; incomplete stats stay unknown', () => {
  assert.deepEqual(buildSeasonArchive([
    { ...barca, season: '2025-26' }, { ...barca, season: '2025/27' }, { ...barca, season: null },
    { ...spain, year: null }, { ...spain, type: null }, { ...barca, team: 'Spain' },
  ]), []);
  const [period] = buildSeasonArchive([{ ...barca, assists: null }]);
  assert.equal(period.totals.goals, 1);
  assert.equal(period.totals.contributions, null);
  assert.equal(period.totals.per90, null);
});

test('milestones combine both teams, put the closest first, and move on at exact boundaries', () => {
  const matches = Array.from({ length: 99 }, (_, i) => ({
    ...barca, id: i + 10, date: new Date(Date.UTC(2025, 6, i + 1)).toISOString().slice(0, 10),
  }));
  const countdown = buildMilestoneCountdown([spain, ...matches]);
  assert.ok(countdown);
  assert.equal(countdown.latest.id, spain.id);
  assert.deepEqual(countdown.targets.map(t => [t.stat, t.clubCount, t.spainCount, t.target, t.remaining]), [
    ['goals', 99, 0, 100, 1],
    ['contributions', 99, 1, 150, 50],
    ['appearances', 99, 1, 150, 50],
    ['assists', 0, 1, 100, 99],
  ]);
});

test('missing data never produces a zero-based career countdown', () => {
  assert.equal(buildMilestoneCountdown([]), null);
  assert.equal(buildMilestoneCountdown([barca, { ...spain, type: null }]), null);
  const result = buildMilestoneCountdown([{ ...barca, assists: null }, spain]);
  assert.deepEqual(result?.targets.map(t => t.stat), ['appearances', 'goals']);
});
