import test from 'node:test';
import assert from 'node:assert/strict';
import { worldCupCopy, worldCupRuns, gameLabels } from './worldCup.ts';
import { cupComparison, cupImageSelection, cupPreviewUrls, cupSelection, cupValue, measures } from './worldCupMetrics.ts';
import { worldCupMoments } from '../competitions/worldCupMoments.ts';
import type { RecordMatch } from './competitionRecords.ts';

test('FIFA events are a separate eight-match series, with no imputed peak speed or blocks', () => {
  const matches = worldCupMoments.map(item => fixture({ ...item, result_score: item.score }));
  const [run] = worldCupRuns(matches);
  assert.equal(run.peakSpeed, 32.9);
  assert.equal(worldCupMoments.reduce((total, game) => total + game.fifa.metres, 0), 64219.4);
  assert.equal(worldCupMoments.reduce((total, game) => total + game.fifa.sprints, 0), 262);
  assert.deepEqual(run.games.map(g => g.moment?.fifa.blocks), [0, 3, 1, 1, 3, 1, 1, 2]);
  assert.deepEqual(run.games.map(g => g.moment?.fifa.topSpeed), [29.0, 32.3, 31.4, 32.8, 31.3, 31.8, 32.9, 31.3]);
  assert.equal(worldCupRuns([...matches, fixture({ id: 99 })])[0].peakSpeed, null);
});

function fixture(changes: Partial<RecordMatch>): RecordMatch {
  return { id: 308, team: 'Spain', type: 'International', competition: 'FIFA World Cup', opponent: 'Saudi Arabia',
    date: '2026-06-21', round: 'Group Stage\n', result_score: '4–0', result_outcome: 'W', minutes: 45, goals: 1,
    assists: 0, rating: '8.2', season: null, year: 2026, ...changes };
}

test('a run separates editions and qualifiers, shows Spain first and does not assume a title', () => {
  const games = [fixture({ id: 314, date: '2026-07-19', round: 'Final', result_score: '1-0',
    opponent: 'Argentina', minutes: 120, rating: null, goals: 0 }), fixture({}), fixture({ id: 409,
      date: '2030-06-01', year: 2030 }), fixture({ id: 200, competition: 'WCQ' })];
  const [next, run] = worldCupRuns(games);
  assert.equal(next.won, false);
  assert.equal(next.games[0].moment, undefined);
  assert.equal(run.won, true);
  assert.deepEqual(run.games.map(g => g.match.id), [308, 314]);
  assert.equal(run.totals.minutes, 165);
  assert.equal(run.ratings.count, 1);
  assert.equal(run.ratings.average, 8.2);
  assert.deepEqual(gameLabels(run.games[0], 'es'), { opponent: 'Arabia Saudí', score: '4–0', rating: '8,2', stage: 'Fase de grupos' });
  assert.equal(gameLabels(run.games[1], 'en').rating, '–');
  assert.equal(worldCupRuns([fixture({ round: 'Final', result_outcome: 'L' })])[0].won, false);
  assert.deepEqual(worldCupRuns([]), []);
});

test('every published moment needs its original fixture, score and goal credits', () => {
  assert.equal(new Set(worldCupMoments.map(m => m.id)).size, 8);
  for (const item of worldCupMoments) {
    const match = fixture({ ...item, result_score: item.score });
    assert.equal(worldCupRuns([match])[0].games[0].moment, item);
    for (const changes of [{ opponent: 'XXX' }, { result_score: '0-8' }, { assists: null }, { goals: 2 }]) {
      assert.equal(worldCupRuns([{ ...match, ...changes }])[0].games[0].moment, undefined);
    }
  }
});

test('search copy names a lone scoring opponent only when the record is complete', () => {
  assert.match(worldCupCopy([fixture({})], 'en').description, /against Saudi Arabia/);
  assert.match(worldCupCopy([fixture({})], 'es').description, /contra Arabia Saudí/);
  assert.doesNotMatch(worldCupCopy([fixture({ goals: null })], 'en').title, /0 goals|null/);
  assert.doesNotMatch(worldCupCopy([fixture({}), fixture({ id: 100, goals: null })], 'en').description, /against/);
});

test('World Cup snippets identify the edition only for a single tournament, keeping confirmed zeros', () => {
  const matches = worldCupMoments.map(item => fixture({ ...item, result_score: item.score }));
  assert.match(worldCupCopy(matches, 'en').title, /2026 World Cup: 1 Goal & 0 Assists$/);
  assert.match(worldCupCopy(matches, 'es').title, /Mundial 2026: 1 gol y 0 asistencias$/);
  const combined = [...matches, fixture({ id: 999, year: 2030, date: '2030-06-30', goals: 1, assists: 1 })];
  assert.match(worldCupCopy(combined, 'en').title, /Yamal World Cup: 2 Goals & 1 Assist$/);
  assert.doesNotMatch(worldCupCopy(combined, 'es').title, /2026|2030/);
  for (const locale of ['en', 'es'] as const) {
    assert.doesNotMatch(worldCupCopy([fixture({ assists: null })], locale).title, /0 |null/);
    assert.doesNotMatch(worldCupCopy([], locale).title, /0 |null|undefined/);
  }
});

test('World Cup social previews retain only a validated selection, including for older editions', () => {
  const matches = worldCupMoments.map(item => fixture({ ...item, result_score: item.score }));
  const runs = worldCupRuns([...matches, fixture({ id: 409, date: '2030-06-01' })]);
  const filters = { fixture: '312', compare: '308', metric: 'breaks' };
  assert.deepEqual(cupPreviewUrls(runs, 'es', '/es/mundial', { ...filters, utm_source: 'chat', year: '2030', format: 'square' }), {
    shared: '/es/mundial?fixture=312&compare=308&metric=breaks',
    image: '/world-cup/chart?locale=es&fixture=312&compare=308&metric=breaks',
  });
  assert.deepEqual(cupPreviewUrls(runs, 'en', '/world-cup', { fixture: '313', metric: 'pressures' }), {
    shared: '/world-cup?fixture=313&metric=pressures',
    image: '/world-cup/chart?locale=en&fixture=313&metric=pressures',
  });
  for (const query of [{}, { fixture: '312' }, { ...filters, fixture: '999' }, { ...filters, compare: '409' },
    { ...filters, compare: ['308', '313'] }, { ...filters, metric: 'unsafe' }, { ...filters, compare: '312' }]) {
    assert.deepEqual(cupPreviewUrls(runs, 'en', '/world-cup', query), {
      shared: '/world-cup', image: '/world-cup/chart?locale=en',
    });
  }
});

test('interactive World Cup values share the same fixture, opponent and metric as both poster formats', () => {
  const matches = worldCupMoments.map(item => fixture({ ...item, result_score: item.score }));
  const [run] = worldCupRuns(matches.toReversed());
  for (const { key } of measures) {
    const q = cupSelection(run, key, 6, 7);
    const stats = cupComparison(run, q);
    assert.equal(stats.metric.key, key);
    assert.deepEqual([stats.selected, stats.compare, stats.count], [6, 7, 8]);
    assert.deepEqual(cupImageSelection(run, q), stats);
    if (key !== 'rating') assert.ok(stats.rows.every(row => row?.[key].url.includes('.pdf#page=')));
  }
  const report = (metric: string) => cupComparison(run, new URLSearchParams({ metric }));
  assert.equal(report('passes').summary, 225);
  assert.equal(report('progressions').summary, 86);
  assert.equal(report('speed').summary, 32.9);
  assert.equal(report('offers').summary, 317);
  assert.equal(cupValue(report('distance').summary, 'distance', 'es'), '64,22');
  assert.deepEqual(report('pressures').values, [1,1,2,1,10,1,8,3]);
  for (const q of ['fixture=313&metric=unknown','fixture=313&compare=313&metric=speed',
    'fixture=313&metric=speed&compare=99','fixture=55&metric=rating']) {
    assert.equal(cupImageSelection(run, new URLSearchParams(q)), null);
  }
  const [bad] = worldCupRuns([{ ...matches[0], opponent: 'Argentina' }, ...matches.slice(1)]);
  assert.equal(cupComparison(bad).available.length, 1);
  assert.equal(cupImageSelection(bad, new URLSearchParams('fixture=313&metric=speed')), null);
});
