import assert from 'node:assert/strict';
import test from 'node:test';
import { copy, dribblesMetadata } from '../dribbles/copy.ts';
import { gameHref } from '../localizedGames/matchText.ts';
import { languageHref } from './locale.ts';
import { languageTag, siteLanguages } from './siteLanguages.ts';
import { SITE_ORIGIN } from './siteOrigin.ts';
import { dribblesByCompetition, rankDribblingMatches, summarizeDribbles, type DribbleMatch } from './dribbles.ts';

function match(id: number, completed: number | null, attempted: number | null, extra: Partial<DribbleMatch> = {}): DribbleMatch {
  return {
    id, date: `2026-03-${String(id).padStart(2, '0')}`, team: 'Barcelona', type: 'Club', opponent: 'Celta Vigo',
    competition: 'La Liga', season: '2025/26', year: 2026, result_score: '2-0', minutes: 90,
    take_ons_successful: completed, take_ons_attempted: attempted, ...extra,
  };
}

test('each dribble report advertises reciprocal translations and keeps team, year and pagination across languages', () => {
  const routes = { en: '/dribbles', es: '/es/regates', fr: '/fr/dribbles', pt: '/pt/dribles', ca: '/ca/regats' };
  const matches = { en: '/matches', es: '/es/partidos', fr: '/fr/matchs', pt: '/pt/jogos', ca: '/ca/partits' };
  const filters = 'team=international&competition=FIFA+World+Cup&year=2026&page=2';
  for (const locale of siteLanguages) {
    const metadata = dribblesMetadata(locale);
    assert.equal(metadata.alternates?.canonical, routes[locale]);
    assert.equal(metadata.openGraph?.url, routes[locale]);
    assert.equal(metadata.title, copy[locale].title);
    assert.deepEqual(metadata.alternates?.languages, {
      ...Object.fromEntries(siteLanguages.map(target => [languageTag[target], SITE_ORIGIN + routes[target]])),
      'x-default': SITE_ORIGIN + routes.en,
    });
    assert.equal(gameHref(42, locale), matches[locale] + '/42');
    assert.equal(languageHref(routes[locale], new URLSearchParams(filters + '&q=unused')), routes[locale] + '?' + filters);
  }
});

test('uses actual minutes, including matches with no attempts, for completed take-ons per 90', () => {
  const totals = summarizeDribbles([
    match(1, 6, 10, { minutes: 60 }),
    match(2, 0, 0, { minutes: 30 }),
    match(3, 2, 6, { minutes: 90 }),
  ]);
  assert.deepEqual(totals, { recorded: 3, withMinutes: 3, completed: 8, attempted: 16, successRate: 0.5, per90: 4 });
});

test('uses matched samples for rates and leaves unrecorded totals blank', () => {
  const totals = summarizeDribbles([
    match(1, 4, 8),
    match(2, 2, 4, { minutes: null }),
    match(3, null, 5),
    match(4, 7, 6),
  ]);
  assert.deepEqual(totals, { recorded: 2, withMinutes: 1, completed: 6, attempted: 12, successRate: 0.5, per90: 4 });
  assert.equal(summarizeDribbles([match(3, null, 5)]).completed, null);
  assert.equal(summarizeDribbles([match(5, 0, 0)]).successRate, null);
});

test('ranks equal completions together, with the newest match first within a tie', () => {
  const rows = [match(1, 14, 25), match(3, 9, 15), match(5, 0, 0), match(2, 14, 18), match(4, 10, null)];
  assert.deepEqual(rankDribblingMatches(rows).map(({ match: { id }, rank, completed, attempted }) => [id, rank, completed, attempted]), [
    [2, 1, 14, 18], [1, 1, 14, 25], [3, 3, 9, 15],
  ]);
});

test('reports distinct competition totals and includes zero-attempt games in competition minutes', () => {
  const rows = [
    match(1, 5, 10),
    match(2, 0, 0),
    match(3, 3, 4, { competition: 'FIFA World Cup', team: 'Spain', type: 'International' }),
  ];
  assert.deepEqual(dribblesByCompetition(rows).map(({ competition, completed, per90 }) => [competition, completed, per90]), [
    ['La Liga', 5, 2.5], ['FIFA World Cup', 3, 3],
  ]);
});
