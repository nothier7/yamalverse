import test from 'node:test';
import assert from 'node:assert/strict';
import archive from '../../../scripts/backfills/fotmob-possession.json' with { type: 'json' };
import passing from '../../../scripts/backfills/fotmob-line-breaks.json' with { type: 'json' };
import details from '../../../scripts/backfills/fotmob-shot-detail.json' with { type: 'json' };
import type { MatchLogRow } from './queries/getMatchLog';
import { chartQuery, lineHref, lineImage, lineReport, summarize } from './lineBreaking.ts';
import { languageHref } from './locale.ts';
import { siteLanguages } from './siteLanguages.ts';

const games: MatchLogRow[] = archive.filter(g => g.date <= '2026-12-02').map(g => {
  const year = Number(g.date.slice(0, 4));
  const start = year - Number(g.date.slice(5, 7) < '08');
  const club = g.team === 'Barcelona';
  return {
    id: g.id, date: g.date, team: g.team, opponent: g.opponent, result_score: g.score.replace('-', '–'),
    competition: g.competition, type: club ? 'Club' : 'International', year,
    season: club ? start + '/' + String(start + 1).slice(2) : null, round: null, location: null,
    result_outcome: null, goals: null, assists: null, minutes: 90, rating: null,
    yellow_cards: null, red_cards: null, take_ons_successful: null, take_ons_attempted: null,
  };
});

const run = (query = '') => lineReport(games.toReversed(), new URLSearchParams(query));

test('every fixture is checked in date/id order; unpublished counts stay unknown', () => {
  const r = run();
  assert.deepEqual(r.entries.map(e => e.game.id), games.toSorted((a,b) => a.date.localeCompare(b.date) || a.id - b.id).map(g => g.id));
  assert.equal(r.entries.length, 208);
  assert.equal(r.entries.filter(e => e.passes === null).length, 137);
  assert.deepEqual(r.summary, { count: 208, covered: 71, total: 531, minutes: 5920, per90: 531 * 90 / 5920 });
  assert.equal(r.bars[0].game.id, 278);
  assert.equal(r.bars[0].passes, 18);
});

test('each passing denominator belongs to the exact FotMob match and player', () => {
  assert.equal(passing.player_id, details.player_id);
  const reports = details.reports.filter(r => r.line_breaking_passes != null && r.date <= '2026-12-02');
  const rows = passing.reports.filter(r => r.date <= '2026-12-02');
  assert.deepEqual(rows.map(r => r.id), reports.map(r => r.id));
  for (const [i, row] of rows.entries()) {
    const { id, date, url, line_breaking_passes } = reports[i];
    assert.deepEqual([row.id, row.date, row.url, row.line_breaking_passes], [id, date, url, line_breaking_passes]);
    assert.ok([row.minutes_played, row.passes_completed, row.passes_attempted].every(Number.isSafeInteger));
    assert.ok(row.minutes_played > 0 && row.minutes_played <= 120);
    assert.ok(row.passes_completed >= 0 && row.passes_completed <= row.passes_attempted);
    assert.ok(row.line_breaking_passes <= row.passes_attempted);
  }
  assert.equal(rows.reduce((n, r) => n + r.passes_completed, 0), 2550);
  assert.equal(rows.reduce((n, r) => n + r.passes_attempted, 0), 3169);
});

test('rates only pair reported counts with their own positive minutes, including explicit zeros', () => {
  assert.deepEqual(summarize([
    { passes: 8, minutes: null }, { passes: 2, minutes: 0 },
    { passes: null, minutes: 60 }, { passes: 0, minutes: 30 },
    { passes: 6, minutes: 60 },
  ]), { count: 5, covered: 4, total: 16, minutes: 90, per90: 6 });
  assert.equal(run('fixture=128').summary.total, null);
  assert.equal(run('fixture=128').summary.per90, null);
  const row = games.find(g => g.id === 278);
  assert.ok(row);
  for (const field of ['opponent', 'team', 'result_score', 'competition', 'date']) {
    assert.equal(lineReport([{ ...row, [field]: 'other' }], new URLSearchParams()).summary.total, null);
  }
});

test('fixture is scoped to its team, season and competition and stays in the comparison', () => {
  const r = run('team=club&period=season:2026/27&competition=La+Liga&fixture=322');
  assert.equal(r.summary.total, 4);
  assert.equal(r.summary.minutes, 62);
  assert.equal(r.summary.count, 1);
  assert.ok(r.bars.some(e => e.game.id === 322));
  assert.equal(run('team=international&fixture=322').filters.fixture, null);
  assert.equal(run('period=season:2024/25&fixture=322').filters.fixture, null);
  for (const lang of siteLanguages) {
    const path = lineHref(lang, r.filters);
    const [base, query] = path.split('?');
    assert.equal(languageHref(base, new URLSearchParams(query)), path);
    const image = new URL(lineImage(lang, r.filters, true), 'https://www.yamalverse.com');
    assert.equal(image.searchParams.get('locale'), lang);
    assert.equal(image.searchParams.get('format'), 'square');
    assert.equal(chartQuery(image.searchParams)?.toString(), query);
  }
  for (const bad of ['fixture=0', 'fixture=1&fixture=2', 'fake=x', 'format=wide', 'team=bad']) {
    assert.equal(chartQuery(new URLSearchParams(bad)), null);
  }
});
