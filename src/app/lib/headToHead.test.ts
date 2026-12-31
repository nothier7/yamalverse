import assert from 'node:assert/strict';
import test from 'node:test';
import { matchupCard } from './bigGameCard.ts';
import { buildHeadToHead, describeMatchup, describeMatchupEs } from './headToHead.ts';
import { profileForOpponent } from './opponents.ts';
import type { MatchLogRow } from './queries/getMatchLog';

const psg = profileForOpponent('PSG', 'Club')!;
const france = profileForOpponent('France', 'International')!;

function match(id: number, overrides: Partial<MatchLogRow> = {}): MatchLogRow {
  return {
    id, date: '2026-03-04', year: 2026, season: '2025/26', type: 'Club', team: 'Barcelona',
    opponent: 'Paris S-G', competition: 'Champions League', round: null, location: null,
    result_score: '1-1', result_outcome: 'D', minutes: 90, goals: 0, assists: 0, rating: null,
    red_cards: null, yellow_cards: null, take_ons_attempted: null, take_ons_successful: null,
    ...overrides,
  };
}

test('counts exact club aliases by season, using logged outcomes even for level scores', () => {
  const report = buildHeadToHead(psg, [
    match(8, { date: '2025-03-04', season: '2024/25', year: 2025, result_outcome: 'W', goals: 1 }),
    match(2, { opponent: 'Paris Saint-Germain', assists: 2, minutes: 30 }),
    match(3, { opponent: ' PSG ', result_outcome: 'L', minutes: 60 }),
    match(4, { opponent: 'PSG B' }), match(5, { type: 'International' }),
  ]);
  assert.ok(report);
  const card = matchupCard(psg, report);
  assert.equal(card.kind, 'Head-to-head');
  assert.equal(card.opponent, 'vs PSG');
  assert.equal(card.crest?.startsWith('/crests/'), true);
  assert.equal(card.appearances, 3);
  assert.equal(card.average, null);
  assert.equal(card.contributions, 3);
  assert.deepEqual(report.matches.map(({ id }) => id), [3, 2, 8]);
  assert.deepEqual(report.totals, { appearances: 3, goals: 1, assists: 2, contributions: 3, minutes: 180, per90: 1.5 });
  assert.deepEqual(report.results, { wins: 1, draws: 1, losses: 1, unknown: 0 });
  assert.deepEqual(report.periods.map(({ label, totals }) => [label, totals.contributions]), [['2025/26', 2], ['2024/25', 1]]);
});

test('groups Spain matches within one season by calendar year and excludes clubs', () => {
  const team = { type: 'International', team: 'Spain', opponent: 'France' } as const;
  const report = buildHeadToHead(france, [
    match(1, { ...team, date: '2025-10-05', year: 2025 }), match(2, team), match(3, { opponent: 'France' }),
  ]);
  assert.deepEqual(report?.periods.map(({ label, totals }) => [label, totals.appearances]), [['2026', 1], ['2025', 1]]);
  assert.equal(buildHeadToHead(france, [match(1)]), null);
});

test('Spanish summaries use the same totals and distinguish club seasons from national-team years', () => {
  const club = buildHeadToHead(psg, [match(1, { goals: 1, assists: 2 })]);
  assert.ok(club);
  const intro = describeMatchupEs(psg, club);
  assert.match(intro.title, /PSG: 1 gol y 2 asistencias/);
  assert.match(intro.summary, /1 gol y 2 asistencias en 1 partido con el Barcelona ante el Paris Saint-Germain \(PSG\)/);
  assert.match(intro.description, /por temporada/);
  const country = buildHeadToHead(france, [match(2, { type: 'International', team: 'Spain', opponent: 'France', assists: null })]);
  assert.ok(country);
  const summary = describeMatchupEs(france, country);
  assert.match(summary.description, /1 partido con España ante Francia.*por año/);
  assert.doesNotMatch(summary.title, /0 |null/);
  assert.doesNotMatch(summary.summary, /0 (goles|asistencias)/);
});

test('averages only usable ratings and shows the top three, breaking ties by recency', () => {
  const rows = [9, '9.0', 8, 10, null, ' ', 'n/a', 11].map((rating, id) => match(id, { rating }));
  const report = buildHeadToHead(psg, rows);
  assert.deepEqual(report?.ratings, { count: 4, average: 9 });
  assert.deepEqual(report?.best.map(({ id }) => id), [3, 1, 0]);
  assert.equal(buildHeadToHead(psg, rows.slice(2, 4))?.best.length, 2);
  assert.deepEqual(buildHeadToHead(psg, rows.slice(3))?.best, []);
  assert.deepEqual(buildHeadToHead(psg, rows.slice(4))?.ratings, { count: 0, average: null });
});

test('keeps a single meeting unranked and missing results and rates unknown', () => {
  const report = buildHeadToHead(psg, [match(1, { rating: 8, result_outcome: null, minutes: null })]);
  assert.ok(report);
  assert.equal(report.matches.length, 1);
  assert.deepEqual(report.best, []);
  assert.deepEqual(report.results, { wins: 0, draws: 0, losses: 0, unknown: 1 });
  assert.equal(report.totals.per90, null);
  for (const data of [{ assists: null }, { goals: null }, { minutes: 0 }]) {
    assert.equal(buildHeadToHead(psg, [match(1, data)])?.totals.per90, null);
  }
});

test('distinguishes competitive El Clásico totals from finals and excludes semi-finals', () => {
  const real = profileForOpponent('Real Madrid', 'Club');
  assert.ok(real);
  const cup = { opponent: real.name, competition: 'Copa del Rey' };
  const report = buildHeadToHead(real, [
    match(1, { ...cup, round: 'Final', goals: 1 }),
    match(2, { ...cup, round: 'Semi-final', assists: 2 }),
    match(3, { ...cup, competition: 'Friendly', goals: 6 }),
  ]);
  assert.ok(report);
  const intro = describeMatchup(real, report);
  assert.match(intro.title, /Real Madrid: 1 El Clásico Goal$/);
  assert.match(describeMatchupEs(real, report).title, /Real Madrid: 1 gol en el Clásico$/);
  assert.match(intro.summary, /1 goal and 2 assists in 2 appearances/);
  assert.match(intro.summary, /1 El Clásico final: 1 goal and 0 assists/);
});

test('a matchup snippet names an actual top-rated date only with at least two rated matches', () => {
  const report = buildHeadToHead(psg, [
    match(1, { date: '2025-04-10', goals: 1, rating: 8.6 }),
    match(2, { date: '2025-04-17', rating: 8.6 }),
    match(3, { date: '2026-04-09', rating: null }),
  ]);
  assert.ok(report);
  const { description, summary } = describeMatchup(psg, report);
  assert.match(description, /1 goal and 0 assists in 3 appearances/);
  assert.match(description, /Best recorded rating: 8\.6 on 17 Apr 2025/);
  assert.match(describeMatchupEs(psg, report).description, /Mejor nota registrada: 8,6 el 17 de abril de 2025/);
  assert.doesNotMatch(summary, /Best recorded/);
  const sparse = buildHeadToHead(psg, report.matches.slice(0, 2));
  assert.ok(sparse);
  assert.doesNotMatch(describeMatchup(psg, sparse).description, /Best recorded/);
});

test('uses results from appearances and omits unverified scoring and outcomes', () => {
  const atleti = profileForOpponent('Atleti', 'Club');
  assert.ok(atleti);
  const report = buildHeadToHead(atleti, [
    match(1, { opponent: 'Atleti', goals: 1, result_outcome: 'W' }),
    match(2, { opponent: 'Atletico Madrid', assists: 2, result_outcome: 'L' }),
  ]);
  assert.ok(report);
  const intro = describeMatchup(atleti, report);
  assert.match(intro.title, /Atlético Madrid: 1 Goal & 2 Assists/);
  assert.match(intro.summary, /Barcelona won 1, drew 0 and lost 1/);
  const partial = buildHeadToHead(france, [
    match(3, { type: 'International', team: 'Spain', opponent: 'France', assists: null, result_outcome: null }),
  ]);
  assert.ok(partial);
  const { title, summary } = describeMatchup(france, partial);
  assert.match(summary, /1 appearance for Spain against France/);
  assert.doesNotMatch(title + summary, /0 [Gg]oals|0 [Aa]ssists|won|lost|null|undefined/);
});
