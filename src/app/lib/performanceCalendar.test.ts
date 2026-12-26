import assert from 'node:assert/strict';
import test from 'node:test';
import { calendarHref, calendarLevel, calendarMonths, calendarReport, type CalendarRow } from './performanceCalendar.ts';
import { siteLanguages, siteAlternates, localizedPath } from './siteLanguages.ts';
import { gameHref } from '../localizedGames/matchText.ts';

const row: CalendarRow = {
  id: 1, date: '2024-02-29', type: 'Club', team: 'Barcelona', opponent: 'Valencia',
  competition: 'La Liga', result_score: '2–1', rating: '8.5', goals: 1, assists: 0, minutes: 90,
};

test('UTC month boundaries and Monday offsets survive leap years, invalid dates and shared dates', () => {
  const report = calendarReport([row, { ...row, id: 2 }, { ...row, id: 3, date: '2024-12-31' },
    { ...row, id: 4, date: '2025-02-29' }, { ...row, id: 5, date: '2026-01-32' },
    { ...row, id: -1, date: '2027-01-01' }], {});
  assert.ok(report);
  assert.deepEqual(report.years, [2024]);
  const months = calendarMonths(report.filters.year, report.matches);
  assert.equal(months.length, 12);
  assert.equal(months[0].offset, 0);
  assert.equal(months[1].offset, 3);
  assert.equal(months[1].days.length, 29);
  assert.deepEqual(months[1].days[28].games.map(game => game.id), [1, 2]);
  assert.equal(months[11].days[30].games[0].id, 3);
  assert.equal(months[11].days[29].games.length, 0);
  assert.equal(calendarMonths(2025, [])[1].days.length, 28);
});

test('only rated games contribute to average; zeroes are not missing; both G+A fields required', () => {
  const games = [row, { ...row, id: 2, rating: null, goals: 0, minutes: 0 },
    { ...row, id: 3, rating: 9, assists: null, minutes: null }, { ...row, id: 4, rating: 0, goals: null, minutes: -1 }];
  const rating = calendarReport(games, {});
  assert.equal(rating?.measured, 2);
  assert.equal(rating?.result, 8.75);
  const ga = calendarReport(games, { stat: 'ga' });
  assert.equal(ga?.result, 1);
  assert.deepEqual(ga?.matches.map(match => calendarLevel('ga', match.ga)), [1, 0, 'missing', 'missing']);
  assert.equal(calendarReport(games, { stat: 'minutes' })?.measured, 2);
  assert.equal(calendarReport([{ ...row, rating: null }], {})?.result, null);
  assert.equal(calendarLevel('rating', 9), 3);
  assert.equal(calendarLevel('minutes', 60), 2);
});

test('calendar links preserve team and metric, ignore unknown filters and allow an empty year for Spain', () => {
  const rows = [row, { ...row, date: '2023-03-01', type: 'International' as const, id: 2 }];
  const report = calendarReport(rows, { year: '2023', team: 'international', stat: 'minutes' });
  assert.ok(report);
  assert.deepEqual(report.matches.map(match => match.id), [2]);
  assert.equal(calendarHref('en', report.filters), '/calendar?year=2023&team=international&stat=minutes');
  assert.equal(calendarReport(rows, { year: '2024', team: 'international' })?.matches.length, 0);
  assert.deepEqual(calendarReport(rows, { year: ['2023'], team: 'invalid', stat: 'unknown' })?.filters,
    { year: 2024, scope: 'all', stat: 'rating' });
  assert.equal(calendarReport([], {}), null);
});

test('filtered calendars, match details and stat cards stay in the selected language', () => {
  const paths = { en: '/calendar', es: '/es/calendario', fr: '/fr/calendrier', pt: '/pt/calendario', ca: '/ca/calendari' };
  for (const lang of siteLanguages) {
    const prefix = lang === 'en' ? '/' : '/' + lang + '/';
    assert.equal(calendarHref(lang, { scope: 'Club', stat: 'ga', year: 2024 }), paths[lang] + '?year=2024&team=club&stat=ga');
    assert.equal(siteAlternates('/calendar', lang).canonical, paths[lang]);
    assert.ok(gameHref(123, lang).startsWith(prefix));
    assert.ok(localizedPath('/stat-cards', lang)?.startsWith(prefix));
  }
});
