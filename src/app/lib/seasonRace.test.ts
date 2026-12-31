import assert from 'node:assert/strict';
import test from 'node:test';
import { periodFilm } from './periodRace.ts';
import { archiveRace, seasonRace } from './seasonRace.ts';
import { seasonWindow } from './seasonWindow.ts';
import { compareTeamPeriods, getTeamPeriods, type TeamStatsMatch } from './teamStats.ts';

function game(date: string, goals: number, assists: number | null = 0): TeamStatsMatch {
  const year = Number(date.slice(0, 4));
  const start = date.slice(5, 7) < '07' ? year - 1 : year;
  return { id: Date.parse(date), date, year, season: start + '/' + String(start + 1).slice(2),
    goals, assists, minutes: 70, competition: 'La Liga' };
}

const club = [
  game('2025-11-12', 1), game('2025-12-08', 1), game('2026-01-14', 2),
  game('2024-11-24', 1), game('2025-01-03', 0, 1), game('2025-01-15', 2),
  game('2023-12-01', 1), game('2023-04-30', 0),
];

test('season race crosses New Year and ends exactly at the selected day, not month end', () => {
  const [latest, earlier] = getTeamPeriods(club, 'Club');
  for (const [first, second] of [[latest, earlier], [earlier, latest]]) {
    const full = compareTeamPeriods(first, second, 'date');
    assert.ok(full);
    for (const metric of ['minutes', 'contributions', 'goals', 'assists'] as const) {
      const window = seasonWindow(full, metric, '2026-01-06');
      const race = seasonRace(window, 'Club');
      assert.deepEqual(race.stops.map(stop => stop.label), ['November', 'December', '6 Jan']);
      assert.deepEqual(race.stops.at(-1)?.rows.map(row => row.value), [window.first[metric], window.second[metric]]);
      assert.equal(race.stops.at(-1)?.rows.find(row => row.id === latest.label)?.context, '2 games');
    }
  }
});

test('same-appearance clips sample equal games, retaining a partial last interval', () => {
  const games = Array.from({length: 19}, (_, i) => String(i + 1).padStart(2, '0'))
    .flatMap(day => [game('2024-10-' + day, 1), game('2023-09-' + day, 2)]);
  const [first, second] = getTeamPeriods(games, 'Club');
  const full = compareTeamPeriods(first, second, 'appearances');
  assert.ok(full);
  const window = seasonWindow(full, 'goals', '17');
  const race = seasonRace(window, 'Club');
  assert.deepEqual(race.stops.map(stop => stop.rows.map(row => row.value)), [[1,2],[5,10],[10,20],[15,30],[17,34]]);
  assert.deepEqual(periodFilm(race).stops.at(-1)?.rows.map(row => row.name), [second.label, first.label]);
});

test('archive races use one cutoff for every club season and exclude periods with no appearances yet', () => {
  const race = archiveRace(club, 'Club');
  assert.ok(race);
  assert.deepEqual(race.stops[0].rows.map(row => row.value), [1, 1, null]);
  assert.deepEqual(race.stops.at(-1)?.rows.map(row => [row.name, row.value]), [
    ['2025/26', 4], ['2024/25', 2], ['2023/24', 1],
  ]);
  assert.equal(archiveRace([club[0]], 'Club'), null);
});

test('Spain uses calendar years, respects leap-day cutoffs, and never turns unknown assists into goals + assists', () => {
  const games = [
    game('2025-02-20', 1), game('2025-03-02', 2), game('2024-02-29', 3), game('2023-01-20', 3, null),
  ];
  const race = archiveRace(games, 'International', 'es');
  assert.ok(race);
  assert.deepEqual(race.stops[1].rows.map(row => row.value), [1, null, null]);
  assert.deepEqual(race.stops[2].rows.map(row => row.value), [3, 3, null]);
  assert.deepEqual(race.stops[2].rows.map(row => row.name), ['2025', '2024', '2023']);
  assert.equal(race.stops[1].label, 'febrero');
  assert.equal(race.stops[1].rows[1].context, '0 partidos');
  assert.equal(race.stops[1].rows[2].context, '1 partido');
  assert.equal(race.stops[1].rows[1].crest, '/spain.png');
});
