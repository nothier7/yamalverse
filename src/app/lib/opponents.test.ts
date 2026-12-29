import assert from 'node:assert/strict';
import test from 'node:test';
import { buildOpponentRecords, describeOpponents, getOpponentPeriods, rankOpponents, type OpponentMatch } from './opponents.ts';

function match(id: number, opponent: string, overrides: Partial<OpponentMatch> = {}): OpponentMatch {
  return {
    id, opponent, date: `2026-02-${String(id).padStart(2, '0')}`, team: 'Barcelona',
    type: 'Club', competition: 'La Liga', year: 2026, season: '2025/26',
    goals: 0, assists: 0, minutes: 90, rating: 7, result_score: '2-0', ...overrides,
  };
}

test('combines confirmed aliases while keeping distinct opponents and scoreless matches', () => {
  const records = buildOpponentRecords([
    match(1, 'Betis', { assists: 1 }), match(2, 'Real Betis', { goals: 2 }),
    match(3, 'Levante UD', { goals: 1 }), match(4, 'Levante'),
    match(5, 'Deportivo'), match(6, 'Deportivo Alaves'),
  ], 'all', 'all');
  const ranked = rankOpponents(records, '', 'contributions');
  assert.deepEqual(ranked.map(({ name, goals, assists, matches }) => [name, goals, assists, matches.map(({ id }) => id)]), [
    ['Betis', 2, 1, [2, 1]], ['Levante', 1, 0, [4, 3]], ['Deportivo', 0, 0, [5]], ['Deportivo Alaves', 0, 0, [6]],
  ]);
  assert.deepEqual(rankOpponents(records, 'ALAVÉS', 'contributions').map(({ name }) => name), ['Deportivo Alaves']);
});

test('finds the canonical database name through either alias', () => {
  const records = buildOpponentRecords([match(1, 'Betis'), match(2, 'Levante')], 'Club', 'all');
  assert.deepEqual(rankOpponents(records, 'Real Betis', 'contributions').map(({ name }) => name), ['Betis']);
  assert.deepEqual(rankOpponents(records, 'Levante UD', 'contributions').map(({ name }) => name), ['Levante']);
});

test('groups profile aliases by team type, and searches by database or public names', () => {
  const records = buildOpponentRecords([
    match(1, 'Paris S-G'), match(2, 'PSG'), match(3, 'Paris Saint-Germain'),
    match(4, 'Paris FC'), match(5, 'Paris S-G', { type: 'International' }),
    match(6, 'Bayern München'), match(7, 'Atletico Madrid'),
  ], 'all', 'all');
  for (const query of ['PSG', 'Saint Germain', 'Paris S-G']) {
    const clubs = rankOpponents(records, query, 'appearances').filter(({ type }) => type === 'Club');
    assert.deepEqual(clubs.map(({ name, matches }) => [name, matches.length]), [['PSG', 3]]);
  }
  assert.deepEqual(rankOpponents(records, 'Bayern Munich', 'appearances').map(({ name }) => name), ['Bayern Munich']);
  assert.deepEqual(rankOpponents(records, 'Atleti', 'appearances').map(({ name }) => name), ['Atlético Madrid']);
  assert.deepEqual(rankOpponents(records, 'PSG', 'appearances').map(({ matches }) => matches.length), [3]);
});

test('filters club seasons and international years without mixing scopes', () => {
  const matches = [
    match(1, 'Betis'), match(2, 'Betis', { season: '2026/27' }),
    match(3, 'France', { team: 'Spain', type: 'International' }),
    match(4, 'France', { team: 'Spain', type: 'International', year: 2025 }),
  ];
  assert.deepEqual(getOpponentPeriods(matches, 'all'), { seasons: ['2026/27', '2025/26'], years: [2026, 2025] });
  assert.deepEqual(buildOpponentRecords(matches, 'all', 'season:2025/26').flatMap(({ matches }) => matches.map(({ id }) => id)), [1]);
  assert.deepEqual(buildOpponentRecords(matches, 'International', 'year:2026').flatMap(({ matches }) => matches.map(({ id }) => id)), [3]);
});

test('sorts by appearances and marks partial totals', () => {
  const records = buildOpponentRecords([
    match(1, 'Villarreal', { goals: 2 }), match(2, 'Getafe'), match(3, 'Getafe', { assists: null }),
  ], 'all', 'all');
  const ranked = rankOpponents(records, '', 'appearances');
  assert.deepEqual(ranked.map(({ name, contributions, complete }) => [name, contributions, complete]), [
    ['Getafe', 0, false], ['Villarreal', 2, true],
  ]);
});

test('independent goal and assist rankings support tied scorer summaries across aliases', () => {
  const records = buildOpponentRecords([
    match(1, 'Betis', { goals: 1 }), match(2, 'Real Betis', { goals: 1 }),
    match(3, 'PSG', { goals: 2 }), match(4, 'Getafe', { assists: 4 }),
  ], 'all', 'all');
  assert.deepEqual(rankOpponents(records, '', 'goals').map(r => r.name), ['Betis', 'PSG', 'Getafe']);
  assert.equal(rankOpponents(records, '', 'assists')[0].name, 'Getafe');
  const summary = describeOpponents(records);
  assert.match(summary, /Betis and PSG/);
  assert.match(summary, /2 goals each/);
  assert.match(summary, /3 opponents/);
  const unique = describeOpponents(records.filter(record => record.name !== 'PSG'));
  assert.match(unique, /2 goals against Betis, more than against any other opponent/);
});

test('a missing goal total or scoreless history does not produce an all-time scoring leader', () => {
  for (const rows of [[], [match(1, 'Betis')], [match(1, 'Getafe', { goals: 1 }), match(2, 'PSG', { goals: null })]]) {
    const summary = describeOpponents(buildOpponentRecords(rows, 'all', 'all'));
    assert.doesNotMatch(summary, /Getafe|0 goals|0 opponents|most goals/);
    assert.match(summary, /goals and assists/);
  }
});
