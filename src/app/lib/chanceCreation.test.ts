import assert from 'node:assert/strict';
import test from 'node:test';
import ledger from '../../../scripts/backfills/score-sequences.json' with { type: 'json' };
import { buildChanceCreationReport, chanceCreationParams, chanceCreationPath, chanceConversionMinimum } from './chanceCreation.ts';
import { canonicalPath, siteAlternates, siteLanguages } from './siteLanguages.ts';
import { languageHref } from './locale.ts';
import { engagementSurface, isReportFilter } from './engagement.ts';
import { SITE_ORIGIN } from './siteOrigin.ts';

const rows = ledger.reports.map(r => {
  const start = Number(r.date.slice(0, 4)) - Number(r.date.slice(5, 7) < '08');
  return {
    id: r.id, date: r.date, team: r.team, opponent: r.opponent, result_score: r.score.replace('-', '–'),
    competition: r.competition, season: start + '/' + String(start + 1).slice(2),
    goals: r.goals.filter(g => g.role === 'goal').length, assists: r.goals.filter(g => g.role === 'assist').length,
  };
});
const report = (query = '') => buildChanceCreationReport(rows, Object.fromEntries(new URLSearchParams(query)));

test('join by fixture and ESPN teammate, not row order, key passes or roster assist totals', () => {
  const view = report();
  assert.deepEqual(buildChanceCreationReport(rows.toReversed().map(row => ({ ...row, key_passes: 999 }))), view);
  assert.deepEqual([view.matches, view.covered, view.players.length, view.chances, view.goals, view.unconverted],
    [208, 208, 45, 380, 73, 307]);
  assert.deepEqual([view.missed, view.saved, view.blocked, view.woodwork], [119, 91, 88, 9]);
  assert.equal(new Set(view.players.map(p => p.slug)).size, 45);
  assert.equal(view.players.filter(p => p.goals).length, 22);
  for (const p of view.players) {
    assert.notEqual(p.id, ledger.playerId);
    assert.equal(p.unconverted, p.missed + p.saved + p.blocked + p.woodwork);
    assert.equal(p.chances, p.goals + p.unconverted);
    assert.equal(p.conversion, 100 * p.goals / p.chances);
    const games = report('player=' + p.slug).evidence;
    assert.equal(games.flatMap(g => g.events).length, p.chances);
    assert.ok(games.every(g => g.events.every(e => e.player === p.id)));
  }
  assert.deepEqual(view.gaps.map(g => [g.id, g.events.length]), [[332, 1], [329, 0], [325, 5], [264, 1], [208, 1]]);
  assert.equal(report('player=gabriel-jesus').evidence.find(g => g.id === 332)?.events[0].outcome, 'goals');
  assert.equal(report('player=raphinha').evidence.find(g => g.id === 144)?.events[0].source, 'LaLiga');
  const coruna = report('player=raphinha').evidence.find(g => g.date === '2026-11-29');
  assert.deepEqual(coruna?.events.map(e => e.minute), ["50'", "57'", "90'+1'"]);
  assert.equal(report('player=jules-kounde').evidence.find(g => g.id === 219)?.events.length, 1);
  assert.equal(buildChanceCreationReport(rows.filter(r => r.id === 281)).chances, 6);
});

test('stale, duplicate and unreviewed rows do not attach evidence or turn missing fields into goals', () => {
  const row = rows.find(r => r.id === 131);
  assert.ok(row);
  assert.equal(buildChanceCreationReport([row]).chances, 1);
  assert.equal(buildChanceCreationReport([row, row]).covered, 0);
  for (const patch of [{ id: 999 }, { date: '2020-01-01' }, { team: null }, { competition: 'Other' },
    { opponent: 'Other' }, { result_score: '3-4' }, { goals: null }, { assists: 0 }, { assists: null }]) {
    const view = buildChanceCreationReport([{ ...row, ...patch }]);
    assert.deepEqual([view.matches, view.covered, view.players.length], [1, 0, 0]);
  }
});

test('recipient rankings keep misses separate from other outcomes and small samples out of rate leaders', () => {
  const top = report().players[0];
  assert.deepEqual([top.slug, top.chances, top.goals, top.missed], ['raphinha', 54, 13, 24]);
  assert.equal(report('sort=goals').players[0].id, top.id);
  assert.equal(report('sort=missed').players[0].id, top.id);
  const other = report('sort=unconverted').players[0];
  assert.deepEqual([other.slug, other.unconverted], ['fermin-lopez', 42]);
  const conversion = report('sort=conversion').players;
  assert.equal(conversion[0].conversion, 60);
  assert.equal(conversion[0].chances, chanceConversionMinimum);
  const boundary = conversion.findIndex(p => p.chances < chanceConversionMinimum);
  assert.ok(conversion.slice(boundary).every(p => p.chances < chanceConversionMinimum));
  assert.ok(conversion.slice(boundary).some(p => p.conversion === 100));
});

test('team, season, calendar year, competition, sort and recipient survive language changes', () => {
  const club = report('team=club'), spain = report('team=spain');
  assert.deepEqual([club.covered, club.chances, club.goals, club.gaps.length], [170, 313, 60, 4]);
  assert.deepEqual([spain.covered, spain.chances, spain.goals, spain.gaps.length], [38, 67, 13, 1]);
  assert.equal(report('period=2025&team=spain').chances, 10);
  const query = 'team=club&period=2025-26&competition=La+Liga&sort=missed&player=fermin-lopez';
  const view = report(query);
  assert.ok(view.valid);
  assert.deepEqual([view.selected?.name, view.chances, view.goals, view.covered], ['Fermín López', 71, 11, 28]);
  assert.equal(chanceCreationParams(view.filters).toString(), query);
  for (const locale of siteLanguages) {
    const { canonical, languages } = siteAlternates('/chance-creation', locale);
    assert.equal(Object.keys(languages).length, 6);
    assert.equal(chanceCreationPath(locale, report().filters), canonical);
    const path = chanceCreationPath(locale, view.filters);
    assert.equal(canonicalPath(path), '/chance-creation');
    assert.equal(languageHref(canonical, new URLSearchParams(query + '&utm_source=x')), path);
    assert.equal(engagementSurface(path), 'playmaking');
    assert.ok(isReportFilter(new URL(canonical, SITE_ORIGIN), new URL(path, SITE_ORIGIN)));
  }
  for (const invalid of ['team=xyz', 'period=1900', 'player=unknown', 'team=club&player=fabian-ruiz',
    'sort=constructor', 'competition=xyz']) assert.equal(report(invalid).valid, false);
  assert.equal(buildChanceCreationReport(rows, { player: ['raphinha', 'pedri'] }).valid, false);
  assert.equal(report('team=spain&competition=La+Liga').players.length, 0);
});
