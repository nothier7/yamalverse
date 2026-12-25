import assert from 'node:assert/strict';
import test from 'node:test';
import { buildBigGameCard, cardDecimal, cardKindEs, clasicoCard, matchupCard } from './bigGameCard.ts';
import { buildHeadToHead } from './headToHead.ts';
import { OPPONENT_PROFILES } from './opponents.ts';
import { recordSummary } from './competitionRecords.ts';
import { readBigGameRound, summarizeBigGameRatings, type BigGameMatch } from './bigGames.ts';
import { summarizeTeamMatches } from './teamStats.ts';

const game: BigGameMatch = {
  id: 1, date: '2025-08-20', team: 'Barcelona', type: 'Club', opponent: 'Real Madrid',
  competition: 'La Liga', round: 'Matchweek 1', season: '2025/26', year: 2025,
  result_score: '2-0', minutes: 90, goals: 1, assists: 0, rating: 8,
};

function selection(matches: BigGameMatch[]): Parameters<typeof buildBigGameCard>[0] {
  return {
    matches, totals: summarizeTeamMatches(matches), ratings: summarizeBigGameRatings(matches),
    view: 'all', scope: 'all', active: { kind: 'all' }, query: '', cutoff: 10, round: undefined,
  };
}

test('Spanish cards localize scope and opponent without changing the underlying totals', () => {
  const match = { ...game, result_outcome: 'W' };
  const finals = clasicoCard('Finals', recordSummary([match]), 'es');
  assert.equal(finals.criteria, 'Finales · 90 minutos');
  assert.equal(cardKindEs[finals.kind], 'El Clásico');
  assert.equal(clasicoCard('All', recordSummary([]), 'es').criteria.startsWith('Todas las competiciones'), true);
  const profile = OPPONENT_PROFILES.find(p => p.slug === 'france');
  assert.ok(profile);
  const report = buildHeadToHead(profile, [{ ...match, team: 'Spain', type: 'International', opponent: 'France' }]);
  assert.ok(report);
  const card = matchupCard(profile, report, 'es');
  assert.equal(card.context, 'España');
  assert.equal(card.opponent, 'vs. Francia');
  assert.equal(card.criteria, 'Todas las competiciones');
  assert.equal(cardKindEs[card.kind], 'Enfrentamientos');
  assert.equal(card.contributions, matchupCard(profile, report).contributions);
  assert.equal(card.crest, matchupCard(profile, report).crest);
});

test('the full selection includes partial ratings and resolves aliases to one crest', () => {
  const matches = Array.from({ length: 21 }, (_, id) => ({
    ...game, id, opponent: id ? 'Real Madrid CF' : 'Real Madrid', rating: id ? null : 8,
  }));
  const card = buildBigGameCard(selection(matches));
  assert.ok(card);
  assert.equal(card.context, 'All competitions');
  assert.equal(card.criteria, 'Knockouts or top 10 opponents');
  assert.equal(card.appearances, 21);
  assert.equal(card.contributions, 21);
  assert.equal(card.per90, 1);
  assert.equal(card.rated, 1);
  assert.equal(card.average, 8);
  assert.equal(card.opponent, 'vs Real Madrid');
  assert.ok(card.crest);
});

test('a multi-club search keeps the query, and only ranked rounds mention the cutoff', () => {
  const filters = selection([game, { ...game, id: 2, opponent: 'Atleti' }]);
  filters.query = 'Madrid';
  filters.round = readBigGameRound('quarter-finals-onward');
  filters.active = { kind: 'season', value: '2025/26' };
  const card = buildBigGameCard(filters);
  assert.equal(card?.context, 'Barcelona · 2025/26');
  assert.equal(card?.opponent, 'Search: Madrid');
  assert.equal(card?.crest, null);
  assert.equal(card?.criteria, 'Quarter-finals onward');
  assert.equal(buildBigGameCard({ ...filters, view: 'ranked', cutoff: 20 })?.criteria,
    'Quarter-finals onward vs top 20 opponents');
});

test('Spanish cards translate the criteria and opponent without changing the crest or numbers', () => {
  const filters = selection([{ ...game, team: 'Spain', type: 'International', opponent: 'France', rating: 8.2 }]);
  filters.active = { kind: 'year', value: 2025 };
  filters.round = readBigGameRound('semi-finals-onward');
  filters.view = 'ranked';
  const card = buildBigGameCard(filters, 'es');
  assert.deepEqual(card, {
    ...buildBigGameCard(filters),
    context: 'España · 2025', criteria: 'Desde semifinales ante rivales del top 10', opponent: 'vs. Francia',
  });
  assert.equal(cardDecimal(card.average, 'es'), '8,20');
  assert.equal(cardDecimal(0, 'es'), '0,00');
  assert.equal(cardDecimal(null, 'es'), undefined);
});

test('empty selections have no card and unknown stats are not zeros', () => {
  assert.equal(buildBigGameCard(selection([])), null);
  const card = buildBigGameCard({
    ...selection([{ ...game, type: 'International', opponent: 'France', goals: 0, assists: null, rating: null }]),
    active: { kind: 'year', value: 2026 },
  });
  assert.equal(card?.context, 'Spain · 2026');
  assert.equal(card?.goals, 0);
  assert.equal(card?.contributions, null);
  assert.equal(card?.average, null);
});
