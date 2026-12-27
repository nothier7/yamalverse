import assert from 'node:assert/strict';
import test from 'node:test';
import { birthday } from './careerRace.ts';
import { clubLimits, clubLineup, clubPreview, clubQuery, clubReport, readClubSelection, type ClubPlayer } from './youngClub.ts';

const rival: ClubPlayer = {
  id: 'one', name: 'Player A', born: '2000-07-13', through: '2019-01-02',
  matches: [['2017-09-14', 0], ['2018-07-13', 2], ['2018-07-14', 1]],
};
const other: ClubPlayer = {
  id: 'two', name: 'Player B', born: '2004-01-02', through: '2022-01-02',
  matches: [['2021-01-01', 1], ['2021-01-02', 0]],
};
function game(date: string, goals: number | null) {
  return { date, team: 'Barcelona', type: 'Club', competition: 'La Liga', goals } satisfies
    NonNullable<Parameters<typeof clubLineup>[0]>[number];
}

const debut = { ...game('2023-04-29', 0), minutes: 7 };
const log = [game('2026-09-01', 1), game('2025-07-14', 3), debut, game('2024-02-29', 1), game('2025-07-13', 2)];

test('birthday cutoff is inclusive and distinguishes pre-debut from unverified totals', () => {
  const lineup = clubLineup(log, [rival, other]);
  assert.ok(lineup);
  const initial = readClubSelection({}, lineup);
  assert.deepEqual(initial, { player: 'all', mode: 'age', at: birthday(18) });
  assert.deepEqual(clubReport(lineup, initial).rows.map(row => [row.date, row.total, row.context]), [
    ['2025-07-13', 3, '3 games'], ['2018-07-13', 2, '2 games'], ['2022-01-02', 1, '2 games'],
  ]);
  const earlier = clubReport(lineup, readClubSelection({ age: '17' }, lineup));
  assert.equal(earlier.rows[1].context, 'Before debut');
  assert.equal(earlier.rows[1].total, 0);
  assert.equal(earlier.rows[2].context, '2 games');
  const later = readClubSelection({ player: 'one', age: '18', days: '1' }, lineup);
  assert.deepEqual(clubReport(lineup, later).rows.map(row => row.total), [6, 3]);
  assert.equal(clubPreview(new URLSearchParams('player=all&age=18&days=1'), lineup), null);
});

test('calendar days include leap day and never roll an extra day into another birthday', () => {
  const lineup = clubLineup(log, [rival]);
  assert.ok(lineup);
  const leapDay = clubReport(lineup, readClubSelection({ age: '16', days: '231' }, lineup));
  assert.deepEqual(leapDay.rows.map(row => row.date), ['2024-02-29', '2017-03-01']);
  const lastDay = clubReport(lineup, readClubSelection({ age: '16', days: '365' }, lineup));
  assert.deepEqual(lastDay.rows.map(row => row.date), ['2024-07-12', '2017-07-12']);
});

test('equal appearances use only first-team competition dates and stop before gaps', () => {
  const lineup = clubLineup([
    ...log.filter(row => row.date !== '2025-07-13'), { ...game('2023-05-01', 99), team: 'Barcelona B' },
    { ...game('2023-05-02', 99), type: 'International', team: 'Spain' },
    { ...game('2023-05-03', 99), competition: 'Club Friendlies' },
    { ...game('2023-05-04', 99), competition: 'Friendly' },
    game('2025-07-13', null),
  ], [rival]);
  assert.ok(lineup);
  assert.equal(clubLimits(lineup, 'all').games, 2);
  const report = clubReport(lineup, readClubSelection({ games: '2' }, lineup));
  assert.deepEqual(report.rows.map(row => [row.total, row.context]), [[1, '16y 231d'], [2, '18y 0d']]);
  assert.equal(clubLineup(null, [rival]), null);
  assert.equal(clubLineup([], [rival]), null);
  assert.equal(clubLineup([debut, debut], [rival]), null);
  assert.equal(clubLineup(log, []), null);
  assert.equal(clubLineup(log, [{ ...rival, matches: [] }]), null);
});

test('every share query recovers the same report; preview rejects extra, repeated and unavailable inputs', () => {
  const lineup = clubLineup(log, [rival, other]);
  assert.ok(lineup);
  for (const player of ['all', 'one', 'two']) {
    const limits = clubLimits(lineup, player);
    for (const mode of ['games', 'age'] as const) {
      for (const at of [mode === 'games' ? 1 : birthday(16), limits[mode]]) {
        const selection = { player, mode, at };
        const query = clubQuery(selection);
        assert.deepEqual(readClubSelection(Object.fromEntries(query), lineup), selection);
        const preview = clubPreview(query, lineup);
        assert.ok(preview);
        assert.deepEqual(clubReport(lineup, preview), clubReport(lineup, selection));
      }
    }
  }
  for (const invalid of ['games=3', 'games=2&games=1', 'age=17&days=365', 'age=18&games=1',
    'age=15', 'age=18&goals=40', 'games=02', 'games=1&player=one']) {
    assert.equal(clubPreview(new URLSearchParams('player=all&' + invalid), lineup), null);
  }
  assert.deepEqual(readClubSelection({ player: '__proto__', age: ['16','17'], goals: '99' }, lineup),
    readClubSelection({}, lineup));
});
