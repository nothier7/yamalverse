import assert from 'node:assert/strict';
import test from 'node:test';
import { rankingSnapshots } from '../big-games/rankingSnapshots.ts';
import {
  bigGameRecordUrl, classifyBigGames, getBigGameSelection, knockoutStage, rankForMatch,
  readBigGameRound, selectBigGames, summarizeBigGameRatings, type BigGameMatch,
} from './bigGames.ts';

function club(id: number, overrides: Partial<BigGameMatch> = {}): BigGameMatch {
  return {
    id, date: '2025-08-20', team: 'Barcelona', type: 'Club', opponent: 'Real Madrid', competition: 'La Liga',
    round: 'Matchweek 1', season: '2025/26', year: 2025, result_score: '2-0', minutes: 90,
    goals: 1, assists: 0, rating: 8, ...overrides,
  };
}

function spain(id: number, overrides: Partial<BigGameMatch> = {}): BigGameMatch {
  return club(id, {
    date: '2026-06-28', team: 'Spain', type: 'International', opponent: 'France', competition: 'FIFA World Cup',
    season: null, year: 2026, round: 'Round of 32', ...overrides,
  });
}

test('official early rounds and qualifying play-offs count, but not groups, leagues or friendlies', () => {
  assert.equal(knockoutStage({ competition: 'FIFA World Cup', round: 'Round of 32' }), 'Round of 32');
  assert.equal(knockoutStage({ competition: 'Champions Lg', round: 'Round of 16' }), 'Round of 16');
  assert.equal(knockoutStage({ competition: 'Copa del Rey', round: 'First Round' }), 'First round');
  assert.equal(knockoutStage({ competition: 'UEFA Nations League', round: 'Semi-finals' }), 'Semi-final');
  assert.equal(knockoutStage({ competition: 'WCQ', round: 'Qualifying play-off' }), 'Play-off');
  assert.equal(knockoutStage({ competition: 'WCQ', round: 'Second Round' }), null);
  assert.equal(knockoutStage({ competition: 'UEFA Euro', round: 'Group Stage' }), null);
  assert.equal(knockoutStage({ competition: 'La Liga', round: 'Final' }), null);
  assert.equal(knockoutStage({ competition: 'Friendlies', round: 'Final' }), null);
});

test('club ranks come from the previous completed edition, with names matched to the log', () => {
  assert.deepEqual(rankForMatch(club(1, { opponent: 'Atletico Madrid' }), rankingSnapshots), {
    rank: 14, system: 'UEFA', edition: '2024/25',
    source: 'https://www.uefa.com/nationalassociations/uefarankings/club/?year=2025',
  });
  assert.equal(rankForMatch(club(2, { opponent: 'Bayern Munich' }), rankingSnapshots)?.rank, 3);
  assert.equal(rankForMatch(club(3, { opponent: 'Dortmund', season: '2022/23' }), rankingSnapshots)?.rank, 19);
  assert.equal(rankForMatch(club(4, { opponent: 'Paris S-G', season: '2027/28' }), rankingSnapshots), null);
});

test('UEFA ranks use the same aliases as opponent profiles without merging unrelated clubs', () => {
  const rank = (opponent: string) => rankForMatch(club(1, { opponent }), rankingSnapshots)?.rank;
  assert.equal(rank('Real Madrid CF'), 1);
  assert.equal(rank('Paris Saint Germain'), 5);
  assert.equal(rank('FC Bayern Munich'), 3);
  assert.equal(rank('FC Bayern München'), 3);
  assert.equal(rank('Paris FC'), undefined);
});

test('Big Games rejects incompatible periods even if both team types have both date fields', () => {
  const entries = classifyBigGames([club(1), spain(2, { season: '2025/26' })], rankingSnapshots);
  const select = (query: string) => getBigGameSelection(entries, new URLSearchParams(query));
  const barca = select('team=club&period=year:2025');
  const national = select('team=international&period=season:2025/26');
  assert.deepEqual(barca.options, { seasons: ['2025/26'], years: [2026] });
  assert.deepEqual(barca.filters.active, { kind: 'all' });
  assert.deepEqual(national.filters.active, { kind: 'all' });
  assert.deepEqual(barca.qualifying.map(({ match }) => match.id), [1]);
  assert.deepEqual(national.qualifying.map(({ match }) => match.id), [2]);
  assert.deepEqual(select('period=season:2025/26').qualifying.map(({ match }) => match.id), [1]);
  assert.deepEqual(select('period=year:2026').qualifying.map(({ match }) => match.id), [2]);
});

test('opponent and cutoff apply together; a live link reopens the same full record without unrelated params', () => {
  const entries = classifyBigGames([
    club(1), spain(2, { round: 'Final' }), spain(3, { opponent: 'England', round: 'Final' }),
  ], rankingSnapshots);
  const params = new URLSearchParams('team=international&period=year:2026&q=+England+&round=finals&top=15&view=ranked&page=3&ref=private&utm_source=old');
  const { filters, qualifying, rankedCounts } = getBigGameSelection(entries, params);
  assert.deepEqual(qualifying.map(({ match }) => match.id), [3]);
  assert.deepEqual(rankedCounts.map(({ count }) => count), [1, 1, 1]);
  const link = bigGameRecordUrl(filters);
  assert.equal(link, 'https://www.yamalverse.com/big-games?team=international&period=year%3A2026&q=England&round=finals&top=15&view=ranked&utm_source=statcard&utm_medium=share');
  assert.deepEqual(getBigGameSelection(entries, new URL(link).searchParams).filters, filters);
  const invalid = new URLSearchParams('view=unknown&round=test&top=0&team=other&period=year:1900');
  assert.equal(bigGameRecordUrl(getBigGameSelection(entries, invalid).filters),
    'https://www.yamalverse.com/big-games?utm_source=statcard&utm_medium=share');
});

test('Spanish and English opponent searches select the same games and keep filters on a Spanish shared URL', () => {
  const entries = classifyBigGames([
    club(1, { opponent: 'FC Bayern München' }), spain(2), spain(3, { opponent: 'England', round: 'Final' }),
  ], rankingSnapshots);
  const search = (q: string) => getBigGameSelection(entries, new URLSearchParams({ q, top: '15' }));
  assert.deepEqual(search('Bayern de Munich').qualifying.map(({ match }) => match.id), [1]);
  assert.deepEqual(search('Francia').qualifying.map(({ match }) => match.id), [2]);
  assert.deepEqual(search('Inglaterra').qualifying.map(({ match }) => match.id), [3]);
  assert.deepEqual(search('Inglaterra').qualifying, search('England').qualifying);
  const { filters } = getBigGameSelection(entries,
    new URLSearchParams('team=international&period=year:2026&q=Inglaterra&round=finals&top=15&view=ranked&page=2'));
  const link = new URL(bigGameRecordUrl(filters, 'es'));
  assert.equal(link.pathname, '/es/grandes-partidos');
  assert.equal(link.searchParams.get('utm_source'), 'statcard');
  assert.equal(link.searchParams.has('page'), false);
  assert.deepEqual(getBigGameSelection(entries, link.searchParams).filters, filters);
});

test('Spain ranks preserve ties and never use future releases or stale editions across gaps', () => {
  assert.equal(rankForMatch(spain(1, { date: '2024-06-20', opponent: 'Colombia' }), rankingSnapshots)?.rank, 12);
  assert.equal(rankForMatch(spain(2, { date: '2024-06-21', opponent: 'Colombia' }), rankingSnapshots)?.rank, 12);
  assert.equal(rankForMatch(spain(3, { date: '2024-06-21', opponent: 'Morocco' }), rankingSnapshots)?.rank, 12);
  assert.equal(rankForMatch(spain(4, { date: '2024-07-18', opponent: 'Croatia' }), rankingSnapshots)?.rank, 9);
  assert.equal(rankForMatch(spain(5, { date: '2024-07-19', opponent: 'Croatia' }), rankingSnapshots)?.rank, 12);
  assert.equal(rankForMatch(spain(6, { date: '2025-10-10' }), rankingSnapshots), null);
  assert.equal(rankForMatch(spain(7, { opponent: 'France' }), rankingSnapshots)?.edition, '2026-06-11');
});

test('cutoffs are cumulative, combined matches count once, and unranked knockouts stay visible', () => {
  const entries = classifyBigGames([
    club(1),
    club(2, { opponent: 'Atletico Madrid' }),
    club(3, { opponent: 'Porto' }),
    spain(4),
    spain(5, { opponent: 'Georgia' }),
    spain(6, { opponent: 'Georgia', round: 'Group stage' }),
  ], rankingSnapshots);
  assert.deepEqual(selectBigGames(entries, 'ranked', 10).map(({ match }) => match.id), [4, 1]);
  assert.deepEqual(selectBigGames(entries, 'ranked', 15).map(({ match }) => match.id), [4, 2, 1]);
  assert.deepEqual(selectBigGames(entries, 'ranked', 20).map(({ match }) => match.id), [4, 3, 2, 1]);
  assert.deepEqual(selectBigGames(entries, 'all', 15).map(({ match }) => match.id), [5, 4, 2, 1]);
  assert.deepEqual(selectBigGames(entries, 'knockout', 10).map(({ match }) => match.id), [5, 4]);
});

test('round filters distinguish exact stages from later rounds and combine with ranking cutoffs', () => {
  const entries = classifyBigGames([
    club(1),
    spain(2, { round: 'Round of 16' }),
    spain(3, { round: 'Quarter-finals' }),
    spain(4, { round: 'Semi-finals', opponent: 'Croatia' }),
    spain(5, { round: 'Final', opponent: 'Georgia' }),
  ], rankingSnapshots);
  const ids = (round: string, view: 'all' | 'ranked' = 'all', cutoff: 10 | 15 = 10) =>
    selectBigGames(entries, view, cutoff, readBigGameRound(round)).map(({ match }) => match.id);
  assert.deepEqual(ids('quarter-finals'), [3]);
  assert.deepEqual(ids('semi-finals'), [4]);
  assert.deepEqual(ids('finals'), [5]);
  assert.deepEqual(ids('quarter-finals-onward'), [5, 4, 3]);
  assert.deepEqual(ids('semi-finals-onward'), [5, 4]);
  assert.deepEqual(ids('quarter-finals-onward', 'ranked'), [3]);
  assert.deepEqual(ids('quarter-finals-onward', 'ranked', 15), [4, 3]);
  assert.deepEqual(ids('not-a-round'), [5, 4, 3, 2, 1]);
});

test('averages only rated matches in the selected round and reports rating coverage', () => {
  const entries = classifyBigGames([
    spain(1, { round: 'Round of 16', rating: 7 }),
    spain(2, { round: 'Quarter-finals', rating: '8.5' }),
    spain(3, { round: 'Semi-finals', rating: 9 }),
    spain(4, { round: 'Final', rating: null }),
    spain(5, { round: 'Final', rating: '' }),
  ], rankingSnapshots);
  const ratingsIn = (round: string) => summarizeBigGameRatings(
    selectBigGames(entries, 'knockout', 10, readBigGameRound(round)).map(({ match }) => match),
  );
  assert.deepEqual(ratingsIn('quarter-finals-onward'), { average: 8.75, count: 2 });
  assert.deepEqual(ratingsIn('finals'), { average: null, count: 0 });
});
