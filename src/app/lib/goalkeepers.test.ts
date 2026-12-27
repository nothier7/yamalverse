import test from 'node:test';
import assert from 'node:assert/strict';
import archive from '../../../scripts/backfills/fotmob-possession.json' with { type: 'json' };
import type { MatchLogRow } from './queries/getMatchLog';
import detail from '../../../scripts/backfills/fotmob-shot-detail.json' with { type: 'json' };
import backfill from '../../../scripts/backfills/fotmob-keepers.json' with { type: 'json' };
import { keeperHref, keeperImage, keeperParams, keeperQuery, keeperReport } from './goalkeepers.ts';
import { shotSource } from './shotMap.ts';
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
    result_outcome: null, goals: null, assists: null, minutes: null, rating: null,
    yellow_cards: null, red_cards: null, take_ons_successful: null, take_ons_attempted: null,
  };
});

const run = (q = '') => keeperReport(games.toReversed(), new URLSearchParams(q));

test('Super Cup maps restore three saves and place three previously counted goals exactly once', () => {
  const ids = [158, 159, 217, 218];
  const fixtures = games.filter(g => ids.includes(g.id));
  const report = keeperReport(fixtures, new URLSearchParams());
  assert.deepEqual(report.summary, { goals: 3, saves: 3, total: 6 });
  assert.deepEqual(report.visible.map(d => [d.match, d.keeper, d.minute, d.result]), [
    [158, 683762, '90+3′', 'goal'], [159, 800882, '67′', 'saved'],
    [217, 660625, '23′', 'saved'], [217, 660625, '52′', 'goal'],
    [218, 170323, '2′', 'saved'], [218, 170323, '22′', 'goal'],
  ]);
  assert.equal(report.mapped, 4);
  assert.ok(report.visible.every(d => d.point && d.url.startsWith('https://webws.365scores.com/')));
  const mismatched = fixtures.map(g => ({ ...g, result_score: '0–9' }));
  assert.equal(keeperReport(mismatched, new URLSearchParams()).assigned, 0);
});

test('every duel has keeper evidence and an eligible result, independent of keeperId', () => {
  const report = run();
  assert.equal(report.games.length, 208);
  assert.equal(report.mapped, 208);
  assert.equal(report.ranking.length, 73);
  assert.deepEqual(report.summary, { goals: 75, saves: 166, total: 241 });
  assert.deepEqual([report.eligible, report.assigned, report.unplaced], [241, 241, 0]);
  assert.equal(new Set(report.visible.map(d => d.id)).size, 241);
  assert.equal(report.visible.filter(d => d.source === 'event').length, 185);
  assert.deepEqual(report.games.map(g => g.id), detail.reports.slice(0,208).map(r => r.id));
  for (const game of report.games) {
    const row = detail.reports.find(r => r.id === game.id);
    const shots = shotSource(game)?.shots;
    assert.ok(row);
    const found = report.visible.filter(d => d.match === game.id);
    assert.equal(found.filter(d => d.result === 'goal').length, row.goals.length);
    for (const shot of shots ?? []) {
      const event: { keeperId?: number; isSavedOffLine: boolean } | undefined = row.events?.find(e => e.id === shot.id);
      const duel = found.find(d => d.id === shot.id);
      assert.equal(!!duel, !shot.isBlocked && shot.isOnTarget && !event?.isSavedOffLine);
      if (duel && event && 'keeperId' in event) assert.equal(duel.keeper, event.keeperId);
    }
  }
});

test('lineup backfill names only the reviewed missing shots or unmapped goal events', () => {
  const { visible } = run();
  assert.equal(backfill.reports.length, 39);
  const events = visible.filter(d => d.source === 'lineup');
  assert.equal(events.length, 56);
  const archived = events.filter(d => typeof d.id === 'number');
  assert.equal(archived.length, 53);
  assert.deepEqual([...new Set(archived.map(d => d.match))], backfill.reports.map(r => r.id));
  for (const r of backfill.reports) {
    const fixture = detail.reports.find(f => f.id === r.id);
    assert.deepEqual([r.date, r.url, r.opponentId], [fixture?.date, fixture?.url, fixture?.opponentId]);
    assert.ok([90,120].includes(r.duration) && r.minutes === r.duration);
    assert.ok(r.keeperId > 0 && r.name.trim());
    const duels = archived.filter(d => d.match === r.id);
    assert.deepEqual(duels.filter(d => d.provider === 'FotMob').map(d => d.id), r.shots);
    assert.deepEqual(duels.filter(d => d.provider === '365Scores').map(d => d.id), r.goals);
    assert.ok(duels.filter(d => d.result === 'saved').length <= r.saves);
    assert.ok(duels.every(d => d.keeper === r.keeperId && d.name.localeCompare(r.name, 'en', { sensitivity: 'base' }) === 0));
  }
});

test('localized keeper selections survive sharing and stale or malformed choices are dropped', () => {
  const query = 'team=club&keeper=170323';
  const report = run(query);
  assert.deepEqual(report.summary, { goals: 2, saves: 9, total: 11 });
  assert.deepEqual(run('keeper=170323').summary, { goals: 2, saves: 11, total: 13 });
  assert.equal(report.selected?.name, 'Thibaut Courtois');
  assert.equal(keeperParams(report.filters).toString(), query);
  for (const locale of siteLanguages) {
    const href = keeperHref(locale, report.filters);
    assert.equal(languageHref(href.split('?')[0], new URLSearchParams(query + '&utm_source=x')), href);
    const url = new URL(keeperImage(locale, report.filters, true), 'https://www.yamalverse.com');
    assert.equal(keeperQuery(url.searchParams)?.toString(), query);
  }
  assert.equal(run('team=international&period=year:2024&keeper=170323').selected, undefined);
  for (const invalid of ['keeper=0', 'keeper=-2', 'keeper=1&keeper=2', 'saves=0', 'format=x']) {
    assert.equal(keeperQuery(new URLSearchParams(invalid)), null);
  }
  const wrong = keeperReport([{ ...games[0], result_score: '8–9' }], new URLSearchParams());
  assert.equal(wrong.mapped, 0);
  assert.equal(wrong.visible.length, 0);
});
