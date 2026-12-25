import assert from 'node:assert/strict';
import test from 'node:test';
import { COMPETITIONS, RECORDS, recordGroupName, recordMatches, recordQuery, recordSplits, recordSummary, recordView, scoringLine, splitRecords, type RecordMatch } from './competitionRecords.ts';
import { englishPath, languageHref, localeAlternates } from './locale.ts';
import { europeanAnalysis, finalsAnalysis } from './insights.ts';

function match(id: number, changes: Partial<RecordMatch> = {}): RecordMatch {
  return {
    id, date: '2026-01-11', team: 'Barcelona', type: 'Club', season: '2025/26', year: 2026,
    competition: 'Champions Lg', round: 'Round of 16', opponent: 'Inter', goals: 1, assists: 0,
    rating: 8, result_score: '2-2', result_outcome: 'W', minutes: 90, ...changes,
  };
}

test('finals are a subset of knockouts, counting both legs, not league or group matches', () => {
  const [finals, knockouts] = RECORDS;
  const rows = [
    match(1, { round: 'Final' }), match(2, { round: 'Group Stage\n' }),
    match(3, { round: 'Final', competition: 'La Liga' }), match(4),
    match(5, { round: 'First Round', competition: 'Copa del Rey' }),
    match(6, { round: 'Quarterfinals' }), match(7, { round: 'Quarter-final' }),
  ];
  assert.deepEqual(recordMatches(finals, rows).map(m => m.id), [1]);
  const selected = recordMatches(knockouts, rows);
  assert.deepEqual(selected.map(m => m.id), [7, 6, 5, 4, 1]);
  assert.deepEqual(splitRecords(selected, 'Stage').map(g => [g.label, g.appearances]),
    [['First round', 1], ['Round of 16', 1], ['Quarter-final', 2], ['Final', 1]]);
});

test('tournament appearances exclude qualifying and the wrong side; Spain years stay separate', () => {
  const wc = COMPETITIONS.find(page => page.slug === 'world-cup');
  assert.ok(wc);
  const international = { type: 'International', team: 'Spain', competition: 'FIFA World Cup' } as const;
  const selected = recordMatches(wc, [
    match(1, { ...international, year: 2022 }), match(2, international),
    match(3, { ...international, competition: 'WCQ' }), match(4, { competition: 'FIFA World Cup' }),
  ]);
  assert.deepEqual(splitRecords(selected, 'Year').map(g => g.label), ['2026', '2022']);
  assert.equal(selected.length, 2);
});

test('shootouts use logged outcomes and unavailable values do not reduce averages', () => {
  const result = recordSummary([match(1), match(2, { rating: null, result_outcome: null, goals: null })]);
  assert.deepEqual(result.results, { wins: 1, draws: 0, losses: 0, unknown: 1 });
  assert.deepEqual(result.ratings, { count: 1, average: 8 });
  assert.equal(result.totals.per90, null);
});

test('one two-assist game is one final with a contribution, missing games are disclosed', () => {
  const report = finalsAnalysis([match(1, { goals: 0, assists: 2 }), match(2, { goals: 0 }), match(3, { goals: null })]);
  assert.equal(report.involved.length, 1);
  assert.equal(report.known, 2);
});

test('all record routes preserve split and group identities across a language switch', () => {
  for (const page of RECORDS) {
    const row = match(1, {
      competition: 'key' in page ? page.key : 'UEFA Euro',
      team: 'key' in page && page.type === 'Club' ? 'Barcelona' : 'Spain', round: 'Final',
    });
    for (const split of recordSplits(page)) {
      const [group] = splitRecords([row], split);
      const query = recordQuery(page, split, group.label);
      const es = localeAlternates('/' + page.slug, 'es').canonical;
      const translated = languageHref(es, query);
      assert.equal(englishPath(translated), '/' + page.slug + '?' + query);
      const view = recordView(page, [row], new URL(translated, 'https://example.com').searchParams);
      assert.ok(view.active);
      assert.deepEqual(view.rows, [row]);
      assert.equal(recordGroupName(split, view.active, 'en'), group.label);
      assert.doesNotMatch(recordGroupName(split, view.active, 'es'), /Spain|Nations League|Spanish Super Cup|EURO|World Cup/);
    }
  }
});

test('Spanish knockout and scoring labels preserve totals, singular forms and incomplete data', () => {
  const rows = [match(1, { round: 'Quarterfinals', assists: 1 }), match(2, { round: 'Final', goals: null })];
  const page = RECORDS[1];
  const view = recordView(page, rows, new URLSearchParams('split=Stage&group=Quarter-final'));
  assert.ok(view.active);
  assert.equal(recordGroupName(view.split, view.active, 'es'), 'Cuartos de final');
  assert.equal(scoringLine(recordSummary(view.rows).totals, 'es'), '1 gol y 1 asistencia en 1 partido');
  assert.equal(scoringLine(recordSummary(rows).totals, 'es'), '2 partidos');
  assert.deepEqual(recordView(page, rows, new URLSearchParams('split=Stage&group=fake')).rows, rows);
  assert.deepEqual(recordView(page, rows, new URLSearchParams('split=Year&group=Final')).rows, rows);
  assert.equal(recordQuery(page, 'Stage').size, 0);
});

test('European comparison matches seasons and uses minutes, not mean game rates', () => {
  const report = europeanAnalysis([
    match(1), match(2, { minutes: 30, goals: 0 }), match(3, { round: 'League Phase' }),
    match(4, { round: 'Group stage', season: '2023/24' }), match(5, { round: null }),
  ]);
  assert.deepEqual(report.seasons, ['2025/26']);
  assert.equal(report.all[0].appearances, 2);
  assert.equal(report.paired[0].appearances, 1);
  assert.equal(report.paired[1].scoring, 0.75);
  assert.equal(report.excluded, 1);
  assert.equal(europeanAnalysis([]).all[0].scoring, null);
});
