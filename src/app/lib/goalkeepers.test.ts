import test from 'node:test';
import assert from 'node:assert/strict';
import archive from '../../../scripts/backfills/fotmob-possession.json' with { type: 'json' };
import type { MatchLogRow } from './queries/getMatchLog';
import detail from '../../../scripts/backfills/fotmob-shot-detail.json' with { type: 'json' };
import backfill from '../../../scripts/backfills/fotmob-keepers.json' with { type: 'json' };
import { keeperHref, keeperImage, keeperParams, keeperQuery, keeperReport } from './goalkeepers.ts';
import { shotSource } from './shotMap.ts';
import { languageHref } from './locale.ts';
import { canonicalPath, localizedPath, siteAlternates, siteLanguages } from './siteLanguages.ts';
import { keeperProfiles, keeperProfilePath } from './goalkeeperProfiles.ts';
import { keeperMeetings, keeperRivalry } from './goalkeeperRivalry.ts';
import fixtures from '../../../scripts/backfills/goalkeeper-fixtures.json' with { type: 'json' };
import scores from '../../../scripts/backfills/score-sequences.json' with { type: 'json' };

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

test('curated rivalry timelines include verified non-duel meetings without changing shot credits', () => {
  assert.equal(games.length, 208);
  const expected = [
    [170323, 2, 11, 6], [177126, 2, 2, 6], [1187702, 3, 10, 5], [1187044, 5, 5, 3],
    [254241, 3, 6, 4], [660625, 2, 7, 8], [278285, 2, 6, 6], [800882, 1, 6, 4],
    [41618, 1, 6, 2], [389050, 1, 5, 7],
  ];
  assert.deepEqual(keeperProfiles.map(p => {
    const rivalry = keeperRivalry(games.toReversed(), p);
    assert.ok(rivalry);
    const { timeline, report, conversion } = rivalry;
    assert.equal(report.selected?.id, p.id);
    assert.equal(conversion, 100 * report.summary.goals / report.summary.total);
    assert.deepEqual(timeline.flatMap(m => m.duels), report.visible);
    assert.ok(timeline.every((m, i) => !i || m.game.date > timeline[i-1].game.date));
    assert.ok(report.visible.every(d => d.keeper === p.id && d.point !== null));
    assert.ok(timeline.every(m => m.duels.length ? !m.lineup : !!m.lineup));
    return [p.id, report.summary.goals, report.summary.saves, timeline.length];
  }), expected);
  const [courtois] = keeperProfiles;
  const match = games.find(g => g.id === 264);
  assert.ok(match);
  assert.equal(keeperRivalry([match], courtois), null);
  const conflict = games.map(g => g.id === match.id ? { ...g, opponent: 'Italy' } : g);
  assert.equal(keeperRivalry(conflict, courtois)?.timeline.length, 5);
});

test('additional meetings require the same fixture, two provider identifiers, and no unblocked shot on target', () => {
  assert.equal(fixtures.reports.length, 16);
  assert.equal(new Set(fixtures.reports.map(f => f.id)).size, 16);
  const keepers = new Map<number, string>();
  for (const f of fixtures.reports) {
    const row = games.find(g => g.id === f.id);
    const es = scores.reports.find(r => r.id === f.id);
    assert.ok(row && es);
    const map = shotSource(row);
    assert.ok(map?.shots);
    assert.deepEqual([f.date, f.opponent, f.score, f.fotmob], [map.date, map.opponent, map.score, map.url]);
    assert.deepEqual([f.date, f.opponent, f.score, f.espn], [es.date, es.opponent, es.score, es.url]);
    assert.equal(f.minutes, 90);
    assert.equal(f.attempts, map.shots.length);
    assert.ok(map.shots.every(s => !s.isOnTarget || s.isBlocked));
    assert.equal(keepers.get(f.keeperId) ?? f.espnId, f.espnId);
    keepers.set(f.keeperId, f.espnId);
  }
  assert.equal(new Set(keepers.values()).size, keepers.size);
  assert.deepEqual(fixtures.reports.filter(f => f.keeperId === 618878).map(f => f.id), [175, 177, 187]);
  assert.ok(!run().ranking.some(k => k.id === 618878));
});

test('Courtois: only shot-level saves before substitution count, full-match zero-duel starts count as meetings', () => {
  const full = run('keeper=170323');
  const club = run('keeper=170323&team=club');
  const international = run('keeper=170323&team=international');
  assert.equal(keeperMeetings(full).length, 6);
  assert.equal(keeperMeetings(club).length, 5);
  assert.equal(keeperMeetings(club).filter(m => m.duels.length).length, 4);
  assert.deepEqual(keeperMeetings(international).map(m => m.game.id), [312]);
  assert.deepEqual(international.visible.map(d => [d.minute, d.result, d.source]),
    [['35′', 'saved', 'event'], ['61′', 'saved', 'event']]);
  assert.equal(keeperMeetings(run('keeper=618878')).length, 0);
  assert.equal(keeperMeetings(run('keeper=170323&team=international&period=year:2024')).length, 0);
});

test('all keeper slugs are unique and round-trip without inheriting a conflicting query', () => {
  const paths = new Set();
  for (const p of keeperProfiles) for (const locale of siteLanguages) {
    const en = keeperProfilePath(p.slug);
    const path = localizedPath(en, locale);
    assert.ok(path);
    paths.add(path);
    assert.equal(canonicalPath(path), en);
    assert.equal(languageHref(path, new URLSearchParams('keeper=1&team=club')), path);
    const alternates = siteAlternates(en, locale);
    assert.equal(alternates.canonical, path);
    assert.equal(Object.keys(alternates.languages).length, 6);
  }
  assert.equal(paths.size, 50);
  for (const bad of ['chart', 'unknown', 'thibaut-courtois/goals']) {
    for (const lang of ['es', 'fr', 'pt', 'ca'] as const) assert.equal(localizedPath(keeperProfilePath(bad), lang), null);
  }
});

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
