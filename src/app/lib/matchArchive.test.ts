import assert from 'node:assert/strict';
import test from 'node:test';
import { outcomeEs, performanceLineEs, scoringLineEs } from './archiveEs.ts';
import { archiveHref, getArchiveOptions, matchScope, readArchiveFilters } from './matchArchive.ts';
import { getArchivePage, getArchiveView } from './matchArchiveResults.ts';
import { archivePaths, performanceLine, relatedRecords } from './matchArchiveContext.ts';
import { getMatchOutcome, readMatchScore } from './matchSummary.ts';
import type { MatchLogRow } from './queries/getMatchLog';
import { siteAlternates } from './siteLanguages.ts';
import { gameDate, gameHref, gameOutcome } from '../localizedGames/matchText.ts';
import { languageHref } from './locale.ts';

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

test('combines inclusive performance minimums and recorded outcomes, excluding unreported values', () => {
  const base = { rating: '8.5', minutes: 60, goals: 1, assists: 2, take_ons_successful: 3, take_ons_attempted: 5 };
  const rows = [match(1, { ...base, result_score: '2–2' }),
    ...[{ rating: null }, { rating: '8.4' }, { minutes: 59 }, { goals: 0 }, { assists: 1 },
      { take_ons_successful: 2 }, { take_ons_successful: null }, { result_outcome: 'L' }].map(
      (change, index) => match(index + 2, { ...base, ...change }))];
  const result = archive(rows, 'result=W&rating=8.5&minutes=60&goals=1&assists=2&dribbles=3');
  assert.deepEqual(result.groups.flatMap(g => g.matches.map(m => m.id)), [1]);
  assert.equal(archive(rows, 'result=L').total, 1);
});

test('ranks use the Big Games edition for each fixture; unknown ranks are not a match', () => {
  const rows = [
    match(1, { opponent: 'Real Madrid' }),
    match(2, { opponent: 'Chelsea' }),
    match(3, { opponent: 'Real Madrid', season: '2028/29' }),
    match(4, { type: 'International', date: '2024-07-18', opponent: 'Croatia' }),
    match(5, { type: 'International', date: '2024-07-19', opponent: 'Croatia' }),
  ];
  const ids = (n: number) => archive(rows, 'top=' + n).groups.flatMap(g => g.matches.map(m => m.id));
  assert.deepEqual(ids(10), [1, 4]);
  assert.deepEqual(ids(15), [2, 1, 5, 4]);
});

test('full sample totals are independent of pagination and preserve unknowns and real zeroes', () => {
  const rows = Array.from({ length: 22 }, (_, i) => match(i + 1, {
    goals: i === 0 ? 2 : 0, rating: i === 0 ? '9.4' : i === 1 ? 7 : null,
    assists: null, minutes: i === 1 ? null : 90, take_ons_successful: 0,
  }));
  for (const page of [1, 2]) {
    const result = archive(rows, 'result=W&page=' + page);
    assert.deepEqual(result.totals, {
      goals: { value: 2, reported: 22 }, assists: { value: null, reported: 0 }, minutes: { value: 1890, reported: 21 },
      rating: { value: 8.2, reported: 2 }, dribbles: { value: 0, reported: 22 },
    });
  }
});

test('advanced archive links keep every filter across pages and languages; bad values drop out', () => {
  const rows = Array.from({ length: 21 }, (_, i) => match(i + 1, {
    opponent: 'Real Madrid', goals: 1, assists: 1, rating: 9, take_ons_successful: 5, take_ons_attempted: 7,
  }));
  const params = { result: 'W', top: '10', rating: '8.5', minutes: '60', goals: '1', assists: '1', dribbles: '5', page: '2' };
  const view = getArchiveView(rows, params);
  assert.ok(view);
  assert.equal(view.canonical, '/matches');
  for (const lang of ['en', 'es', 'fr', 'pt', 'ca'] as const) {
    const base = siteAlternates('/matches', lang).canonical;
    assert.equal(archiveHref(view.filters, lang), base + '?' + new URLSearchParams(params));
    assert.equal(languageHref(base, new URLSearchParams(params)), archiveHref(view.filters, lang));
  }
  const invalid = getArchiveView(rows, { top: '11', result: 'foo', minutes: '-1', goals: '2.7',
    assists: ['1', '1'], rating: '10.5', dribbles: '1e2' });
  assert.ok(invalid);
  assert.equal(archiveHref(invalid.filters), '/matches');
});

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

test('Spanish and English archives share opponent aliases and preserve filters when paginating', () => {
  const rows = Array.from({ length: 21 }, (_, index) =>
    match(index + 1, { team: 'Spain', type: 'International', opponent: 'France', competition: 'UEFA Euro' }));
  for (const q of ['France', 'Francia']) {
    const params = { team: 'international', page: '2', q };
    const es = getArchiveView(rows, params, 'es');
    assert.ok(es);
    assert.equal(es.archive.total, 21);
    assert.equal(es.archive.groups[0].label, 'agosto de 2026');
    assert.deepEqual(es.archive.groups[0].matches, getArchiveView(rows, params)?.archive.groups[0].matches);
    assert.equal(archiveHref(es.filters, 'es'), `/es/partidos?team=international&q=${q}&page=2`);
  }
  assert.equal(getArchiveView([match(1, { opponent: 'Bayern Munich' })], { q: 'bayern de munich' }, 'es')?.archive.total, 1);
});

test('translated archive filters, dates, links and results survive changing language on the second page', () => {
  const rows = Array.from({ length: 21 }, (_, index) =>
    match(index + 1, { team: 'Spain', type: 'International', opponent: 'Germany', competition: 'UEFA Euro' }));
  const languages = [
    ['fr', '/fr/matchs', 'Allemagne', 'août', 'Victoire'],
    ['pt', '/pt/jogos', 'Alemanha', 'agosto', 'Vitória'],
    ['ca', '/ca/partits', 'Alemanya', 'agost', 'Victòria'],
  ] as const;
  for (const [lang, base, q, month, victory] of languages) {
    const view = getArchiveView(rows, { page: '2' }, lang);
    assert.ok(view);
    assert.equal(siteAlternates(view.canonical, lang).canonical, base + '?page=2');
    assert.ok(view.archive.groups[0].label.includes(month));
    assert.ok(gameDate(rows[0].date, lang, true).includes(month));
    assert.equal(gameHref(1, lang), base + '/1');
    assert.equal(gameOutcome('W', lang)?.label, victory);
    for (const locale of ['en', 'es', 'fr', 'pt', 'ca'] as const) {
      const filters = { team: 'international', year: '2026', competition: 'UEFA Euro', q, page: '2' };
      const filtered = getArchiveView(rows, filters, locale);
      assert.ok(filtered);
      assert.equal(filtered.canonical, '/matches');
      assert.equal(filtered.archive.groups[0].matches[0].id, 1);
      assert.equal(archiveHref(filtered.filters, lang), base + '?' + new URLSearchParams(filters));
      assert.equal(getArchiveView(rows, { ...filters, page: '3' }, locale), null);
    }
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
  assert.equal(outcomeEs(row.result_outcome)?.label, 'Victoria');
  assert.equal(outcomeEs('D')?.label, 'Empate');
  assert.equal(outcomeEs('L')?.code, 'D');
  assert.equal(outcomeEs(null), null);
});

test('Spanish summaries keep team perspective, grammar and missing stats', () => {
  const spain = match(3, { team: 'Spain', type: 'International', opponent: 'France', goals: 1, result_score: '1–0' });
  assert.equal(performanceLineEs(spain), 'Lamine Yamal participó directamente en el único gol de España en 90 minutos.');
  assert.match(performanceLineEs(match(1, { assists: 2 })) ?? '', /2 de los 2 goles del Barcelona/);
  assert.equal(performanceLineEs(match(2, { goals: null, minutes: 1 })), 'Lamine Yamal jugó 1 minuto.');
  assert.equal(performanceLineEs(match(3, { minutes: null, assists: null })), null);
  const totals = { goals: 1, assists: 1, contributions: 2, appearances: 1, minutes: 90, per90: 2 };
  assert.equal(scoringLineEs(totals), '1 gol y 1 asistencia en 1 partido');
  assert.equal(scoringLineEs({ ...totals, appearances: 2, goals: null }), '2 partidos');
});

test('links unfiltered pages to their own canonical URLs and walks every valid ID once', () => {
  const rows = Array.from({ length: 41 }, (_, index) => match(index + 1));
  rows.push(match(0), match(-1), match(2.5), match(2_147_483_648));
  const ids = [];
  for (const page of [1, 2, 3]) {
    const view = getArchiveView(rows, { page: String(page), utm_source: 'example' });
    assert.ok(view);
    assert.equal(view.canonical, page === 1 ? '/matches' : `/matches?page=${page}`);
    assert.equal(view.archive.pageCount, 3);
    ids.push(...view.archive.groups.flatMap(({ matches }) => matches.map(({ id }) => id)));
  }
  assert.deepEqual(ids, Array.from({ length: 41 }, (_, i) => 41 - i));
  for (const page of ['', '0', '-1', '2.5', 'NaN', '4', ['2', '3']]) {
    assert.equal(getArchiveView(rows, { page }), null);
  }
});

test('retains valid search filters across pages but canonicalizes filtered pages to the archive', () => {
  const rows = Array.from({ length: 21 }, (_, index) => match(index + 1));
  const view = getArchiveView(rows, {
    page: '2', team: 'club', q: 'Real Betis', season: '2026/27', competition: 'La Liga',
  });
  assert.ok(view);
  assert.equal(view.canonical, '/matches');
  assert.equal(archiveHref({ ...view.filters, page: 1 }), '/matches?team=club&season=2026%2F27&competition=La+Liga&q=Real+Betis');
  assert.equal(view.archive.groups[0].matches[0].id, 1);
  assert.equal(getArchiveView(rows, { q: 'France', page: '2' }), null);
  assert.equal(getArchiveView(rows, { q: 'France' })?.archive.total, 0);
});

test('drops a stale period and competition from another team without losing the opponent search', () => {
  const rows = [match(1), match(2, { team: 'Spain', type: 'International', season: null, competition: 'UEFA Euro', opponent: 'France' })];
  const view = getArchiveView(rows, { team: 'international', q: 'France', season: '2026/27', competition: 'La Liga' });
  assert.ok(view);
  assert.equal(view.archive.total, 1);
  assert.equal(archiveHref(view.filters), '/matches?team=international&q=France');
});

test('sitemap uses only distinct real match IDs and links to their team periods', () => {
  const club = match(25, { opponent: 'Real Madrid', competition: 'Champions Lg', round: 'Final' });
  const spain = match(44, { team: 'Spain', type: 'International', opponent: 'France', competition: 'UEFA Nations League' });
  assert.deepEqual(archivePaths([club, spain, club, match(0), match(2_147_483_648)]).sort(),
    ['/matches/25', '/matches/44', '/seasons/2026-27', '/seasons/spain-2026']);
  assert.deepEqual(relatedRecords(club).map(link => link.href),
    ['/seasons/2026-27', '/opponents/real-madrid', '/champions-league', '/finals']);
  assert.deepEqual(relatedRecords(spain).map(link => link.href),
    ['/seasons/spain-2026', '/opponents/france', '/nations-league']);
  assert.deepEqual(relatedRecords(club, 'es').map(link => link.href),
    ['/es/temporadas/2026-27', '/es/rivales/real-madrid', '/es/champions-league', '/es/finales']);
  assert.deepEqual(relatedRecords(spain, 'es').map(link => link.href),
    ['/es/temporadas/spain-2026', '/es/rivales/francia', '/es/liga-de-naciones']);
  assert.ok(relatedRecords(match(1, { opponent: 'A & B' }), 'es').some(link => link.href === '/es/partidos?q=A+%26+B'));
  assert.ok(relatedRecords(match(1, { opponent: 'A & B' })).some(link => link.href === '/matches?q=A+%26+B'));
});

test('match summaries respect missing scoring data and the team-first score', () => {
  assert.match(performanceLine(match(1, { goals: 1 })) ?? '', /1 of 2 goals for Barcelona/);
  assert.match(performanceLine(match(1)) ?? '', /without a goal or an assist/);
  assert.equal(performanceLine(match(1, { goals: null })), 'Lamine Yamal played 90 minutes for Barcelona.');
  assert.equal(performanceLine(match(1, { minutes: null, assists: null })), null);
});
