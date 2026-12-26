import assert from 'node:assert/strict';
import test from 'node:test';
import { bigGameReport, performanceText } from './bigGameReport.ts';
import { bigGameQuery, bigGameSocial, readBigGamePreview } from './bigGameSocial.ts';
import type { BigGameEntry, BigGameMatch } from './bigGames.ts';

function fixture(id: number, rank: number | null, overrides: Partial<BigGameMatch> = {}): BigGameEntry {
  return {
    match: {
      id, date: '2025-03-19', type: 'Club', team: 'Barcelona', season: '2024/25', year: 2025,
      competition: 'Champions Lg', opponent: 'Dortmund', result_score: '3-0', round: null,
      minutes: 90, goals: 1, assists: 1, rating: 8, ...overrides,
    },
    rank: rank === null ? null : { rank, edition: '2023/24', system: 'UEFA', source: 'https://www.uefa.com/' },
    knockout: overrides.round ?? null,
  };
}

test('selection and rest divide the same team, period and opponent pool without double counting', () => {
  const entries = [
    fixture(1, 4, { round: 'Final' }), fixture(2, 4), fixture(3, null),
    fixture(4, 4, { opponent: 'PSG' }), fixture(5, 4, { season: '2023/24' }),
    fixture(6, 4, { type: 'International' }),
  ];
  const filtered = bigGameReport(entries, new URLSearchParams('team=club&period=season:2024/25&q=dortmund&round=finals'), 'en');
  assert.equal(filtered.selected.ga.count, 1);
  assert.equal(filtered.otherCount, 2);
  assert.equal(filtered.pool.length, 3);
  assert.deepEqual(filtered.bands.map(b => b.count), [1, 0, 0, 0]);
  const knockout = bigGameReport(entries, new URLSearchParams('view=knockout'), 'en');
  assert.equal(knockout.bands[0].count, 1);
  assert.equal(knockout.otherCount, 5);
});

test('uses recorded minutes per stat, weights duels by attempts and preserves known zeroes', () => {
  const report = bigGameReport([
    fixture(1, 5, { minutes: 45, key_passes: 2, take_ons_successful: 0, duels_won: 0, duels_attempted: 1 }),
    fixture(2, 6, { minutes: 45, key_passes: null, big_chances_created: 1, take_ons_successful: 1, duels_won: 2, duels_attempted: 3 }),
    fixture(3, 7, { minutes: 0, key_passes: 7, duels_won: 6, duels_attempted: null, rating: null }),
    fixture(4, 8, { minutes: null, fouls_drawn: 3, rating: null }),
    fixture(5, 15, { minutes: 45, key_passes: 0, duels_won: 0, duels_attempted: 0, assists: null }),
  ], new URLSearchParams(), 'en');
  assert.deepEqual(report.selected.keyPasses, { count: 1, value: 4 });
  assert.deepEqual(report.selected.bigChances, { count: 1, value: 2 });
  assert.deepEqual(report.other.bigChances, { count: 0, value: null });
  assert.deepEqual(report.selected.dribbles, { count: 2, value: 1 });
  assert.deepEqual(report.selected.fouls, { count: 0, value: null });
  assert.deepEqual(report.selected.duels, { count: 2, value: 50 });
  assert.deepEqual(report.selected.rating, { count: 2, value: 8 });
  assert.deepEqual(report.other.keyPasses, { count: 1, value: 0 });
  assert.deepEqual(report.other.duels, { count: 1, value: null });
  assert.deepEqual(report.other.ga, { count: 0, value: null });
  assert.equal(performanceText('duels', 50, 'es'), '50,0%');
});

test('the headline, chart and preview use the same minutes for G+A per 90', () => {
  for (const minutes of [null, 0]) {
    const report = bigGameReport([fixture(1, 5), fixture(2, 6, { minutes })], new URLSearchParams(), 'en');
    assert.deepEqual(report.selected.ga, { count: 1, value: 2 });
    assert.equal(report.totals.goals, 2);
    assert.equal(report.totals.per90, report.selected.ga.value);
    assert.equal(report.card?.per90, report.selected.ga.value);
    assert.match(bigGameSocial(report, 'en')?.summary ?? '', /G\+A per 90: 2\.00/);
  }
});

test('every verified top-20 rank goes to one band, independent of the cutoff; no guessed band', () => {
  const entries = [1, 5, 6, 10, 11, 15, 16, 20, null].map((rank, i) => fixture(i, rank, { goals: i, assists: 0 }));
  const report = bigGameReport(entries, new URLSearchParams('view=ranked&top=10'), 'en');
  assert.equal(report.totals.appearances, 4);
  assert.equal(report.otherCount, 5);
  assert.deepEqual(report.bands.map(b => b.count), [2, 2, 2, 2]);
  assert.deepEqual(report.bands.map(b => b.value), [0.5, 2.5, 4.5, 6.5]);
});

test('localized link previews reflect the full filtered selection, never pagination or tracking', () => {
  const params = bigGameQuery({ team: 'club', period: 'season:2024/25', view: 'ranked', top: '15',
    q: 'dortmund', page: '2', utm_source: 'statcard', round: ['finals', 'x'] });
  const report = bigGameReport(Array.from({ length: 24 }, (_, i) => fixture(i, 12)), new URLSearchParams(params), 'es');
  const social = bigGameSocial(report, 'es');
  assert.ok(social);
  assert.equal(social.url, '/es/grandes-partidos?team=club&period=season%3A2024%2F25&q=dortmund&top=15&view=ranked');
  const query = new URL(social.image.url, 'https://www.yamalverse.com').searchParams;
  const parsed = readBigGamePreview(query);
  assert.equal(parsed?.locale, 'es');
  assert.equal(parsed?.filters.toString(), social.url.split('?')[1]);
  assert.match(social.summary, /Partidos: 24/);
  assert.match(social.summary, /G\+A por 90: 2,00/);
  assert.doesNotMatch(social.summary, /en el resto/);
  assert.equal(bigGameSocial(bigGameReport([], query, 'en'), 'en'), null);
});

test('preview requests reject noisy or repeated filters', () => {
  for (const params of ['top=20', 'locale=de', 'locale=en&top=12', 'locale=es&team=barca', 'locale=en&page=2',
    'locale=en&period=2026', 'locale=en&top=20&top=15', 'locale=es&q=' + 'a'.repeat(81)]) {
    assert.equal(readBigGamePreview(new URLSearchParams(params)), null);
  }
});

test('translated opponent filters, shared links and previews retain the same selection in every language', () => {
  const entries = [fixture(1, 4, { opponent: 'Germany', type: 'International', team: 'Spain', round: 'Final' })];
  for (const [locale, path, name, goals] of [
    ['en', '/big-games', 'Germany', 'Goals'],
    ['es', '/es/grandes-partidos', 'Alemania', 'Goles'],
    ['fr', '/fr/grands-matchs', 'Allemagne', 'Buts'],
    ['pt', '/pt/grandes-jogos', 'Alemanha', 'Gols'],
    ['ca', '/ca/grans-partits', 'Alemanya', 'Gols'],
  ] as const) {
    const params = new URLSearchParams({ team: 'international', q: name, round: 'finals' });
    const report = bigGameReport(entries, params, locale);
    const social = bigGameSocial(report, locale);
    assert.ok(social);
    assert.equal(report.totals.appearances, 1);
    assert.equal(report.ratings.average, 8);
    assert.equal(social.url, path + '?' + params);
    assert.ok(social.summary.includes(name));
    assert.ok(social.summary.includes(goals + ': 1'));
    const image = new URL(social.image.url, 'https://www.yamalverse.com');
    assert.equal(readBigGamePreview(image.searchParams)?.locale, locale);
    assert.deepEqual(bigGameReport(entries, params, 'en').selected, report.selected);
  }
});
