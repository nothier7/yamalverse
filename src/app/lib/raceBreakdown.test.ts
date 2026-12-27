import assert from 'node:assert/strict';
import test from 'node:test';
import { buildMatchup, compareAt, type Game, type Opponents } from './careerRace.ts';
import { messiArchive } from './messiArchive.ts';
import { ronaldoArchive } from './ronaldoArchive.ts';
import { playbackAt, raceBreakdown } from './raceBreakdown.ts';
import { raceStandings } from './raceGraphic.ts';

const all = { messi: messiArchive, ronaldo: ronaldoArchive };
const opponents: Opponents[] = [
  { rival: 'messi', archive: all.messi },
  { rival: 'ronaldo', archive: all.ronaldo },
  { rival: 'both', archive: all },
];

function game(date: string, type: Game['type'] = 'Club'): Game {
  return { date, type, opponent: 'Opponent', goals: 1, assists: 2, minutes: 90 };
}

test('playback resumes from the selected position and stops at the shared cutoff', () => {
  const race = { min: 10, max: 110 };
  assert.equal(playbackAt(race, 10, 0), 10);
  assert.equal(playbackAt(race, 10, 8_000), 60);
  assert.equal(playbackAt(race, 60, 1_000), 66);
  assert.equal(playbackAt(race, 60, 12_000), 110);
  assert.equal(playbackAt({ min: 1, max: 1 }, 1, 16_000), 1);
});

test('season boundaries, gaps, partial samples and unknown assists stay distinct', () => {
  const race = buildMatchup([
    { ...game('2023-07-31'), assists: null }, game('2023-08-01'), game('2025-09-05'),
  ], opponents[2], 'games', 'club');
  const score = compareAt(race, null);
  const { rows } = raceBreakdown(score, race.team, 'ga');
  assert.deepEqual(rows.map(row => [row.number, row.cells[0].period]), [
    [1, { label: '2022/23', games: 1, value: null, partial: false }],
    [2, { label: '2023/24', games: 1, value: 3, partial: false }],
    [4, { label: '2025/26', games: 1, value: 3, partial: true }],
  ]);
  assert.equal(raceBreakdown(score, race.team, 'goals').rows[0].cells[0].period?.value, 1);
  assert.equal(raceStandings(score, 'ga')[0].proportion, null);
  assert.equal(raceStandings(score, 'goals')[0].proportion, 1);
});

test('international rows use calendar years and never show future appearances', () => {
  const games = ['2023-12-30', '2024-01-01', '2024-11-01'].map(date => game(date, 'International'));
  const race = buildMatchup(games, opponents[0], 'games', 'international');
  const { rows } = raceBreakdown(compareAt(race, 2), race.team, 'assists');
  assert.deepEqual(rows.map(row => row.cells[0].period), [
    { label: '2023', games: 1, value: 2, partial: false },
    { label: '2024', games: 1, value: 2, partial: true },
  ]);
});

test('every player’s seasonal totals reconcile to the chart at early, mid and final cutoffs', () => {
  const games = Array.from({ length: 240 }, (_, index) => game(
    new Date(Date.UTC(2023, 3, 29 + index * 6)).toISOString().slice(0, 10),
    index % 5 === 0 ? 'International' : 'Club',
  ));
  for (const opponent of opponents)
    for (const mode of ['games', 'age'] as const)
      for (const scope of ['all', 'club', 'international'] as const) {
        const race = buildMatchup(games, opponent, mode, scope);
        for (const at of [race.min, Math.floor((race.min + race.max) / 2), race.max])
          for (const stat of ['ga', 'goals', 'assists'] as const) {
            const score = compareAt(race, at);
            const { rows } = raceBreakdown(score, scope, stat);
            const standings = raceStandings(score, stat);
            standings.forEach(({ player, line, proportion }, i) => {
              const periods = rows.flatMap(row => row.cells[i].period ?? []);
              assert.equal(periods.reduce((sum, period) => sum + period.games, 0), line.games, player);
              assert.equal(periods.reduce((sum, period) => sum + Number(period.value), 0), line[stat], player);
              assert.ok(proportion !== null && proportion >= 0 && proportion <= 1);
            });
          }
      }
});
