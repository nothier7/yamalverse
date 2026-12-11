import assert from 'node:assert/strict';
import test from 'node:test';
import { getArchiveOptions, getArchivePage, matchScope, readArchiveFilters } from './matchArchive.ts';
import { getMatchOutcome, readMatchScore } from './matchSummary.ts';
import type { MatchLogRow } from './queries/getMatchLog';

function match(id: number, overrides: Partial<MatchLogRow> = {}): MatchLogRow {
  return {
    id, date: '2026-08-22', season: '2026/27', year: 2026, team: 'Barcelona', type: 'Club', round: 'Matchweek 1',
    opponent: 'Betis', competition: 'La Liga', location: 'Home', result_score: '2-0', result_outcome: 'W',
    goals: 0, assists: 0, minutes: 90, rating: null, yellow_cards: 0, red_cards: 0, take_ons_successful: 0, take_ons_attempted: 0,
    ...overrides,
  };
}

function archive(rows: MatchLogRow[], query: string) {
  const params = new URLSearchParams(query);
  const options = getArchiveOptions(rows, matchScope(params.get('team')));
  return getArchivePage(rows, readArchiveFilters(params, options));
}

test('filters by scope, competition, year and opponent alias together', () => {
  const rows = [
    match(1, { date: '2025-08-23', season: '2025/26', year: 2025 }),
    match(2), match(3, { competition: 'Copa del Rey' }),
    match(4, { team: 'Spain', type: 'International', opponent: 'France', competition: 'FIFA World Cup' }),
  ];
  const club = archive(rows, 'team=club&competition=La+Liga&year=2026&q=Real+Betis');
  assert.equal(club.total, 1);
  assert.deepEqual(club.groups.flatMap(({ matches }) => matches.map(({ id }) => id)), [2]);
  const country = archive(rows, 'team=international&competition=FIFA+World+Cup');
  assert.deepEqual(country.groups.flatMap(({ matches }) => matches.map(({ id }) => id)), [4]);
});

test('keeps legacy friendly links scoped to international friendlies', () => {
  const spain = { team: 'Spain', type: 'International' } as const;
  const rows = [
    match(1, { ...spain, competition: 'Friendlies (M)' }),
    match(2, { ...spain, competition: 'FIFA World Cup' }),
    match(3, { ...spain, competition: 'Friendlies (M)' }),
  ];
  for (const competition of ['Friendly', 'Friendlies+(M)']) {
    const page = archive(rows, `team=international&competition=${competition}`);
    assert.deepEqual(page.groups.flatMap(({ matches }) => matches.map(({ id }) => id)), [3, 1]);
  }
});

test('paginates newest first, breaks date ties by ID, and clamps out-of-range pages', () => {
  const rows = Array.from({ length: 21 }, (_, index) => match(index + 1));
  const first = archive(rows, 'page=-1');
  const last = archive(rows, 'page=60');
  assert.deepEqual(first.groups.map(({ label, matches }) => [label, matches[0]?.id, matches.at(-1)?.id]), [['August 2026', 21, 2]]);
  assert.equal(last.page, 2);
  assert.deepEqual(last.groups.flatMap(({ matches }) => matches.map(({ id }) => id)), [1]);
});

test('keeps the stored win when the numeric score is tied after extra time', () => {
  const row = match(1, { result_score: '2-2', result_outcome: 'W' });
  assert.deepEqual(readMatchScore(row.result_score), { teamScore: 2, opponentScore: 2 });
  assert.equal(getMatchOutcome(row.result_outcome)?.label, 'Win');
});
