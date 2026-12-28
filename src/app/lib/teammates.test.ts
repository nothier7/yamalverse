import assert from 'node:assert/strict';
import test from 'node:test';
import ledger from '../../../scripts/backfills/score-sequences.json' with { type: 'json' };
import { teammatesArchive } from './teammatesArchive.ts';
import { teammateParams, teammateReport } from './teammates.ts';
import { canonicalPath, localizedPath, siteLanguages } from './siteLanguages.ts';
import { languageHref } from './locale.ts';

const rows = ledger.reports.map(r => {
  const year = Number(r.date.slice(0, 4)) - Number(r.date.slice(5, 7) < '08');
  return {
    id: r.id, date: r.date, team: r.team, opponent: r.opponent, result_score: r.score.replace('-', '–'),
    competition: r.competition, season: year + '/' + String(year + 1).slice(2),
    goals: r.goals.filter(g => g.role === 'goal').length, assists: r.goals.filter(g => g.role === 'assist').length,
    minutes: 90, rating: null,
  };
});
const archive = teammatesArchive(rows.toReversed());
function report(q = '') {
  const view = teammateReport(archive, new URLSearchParams(q));
  assert.ok(view);
  return view;
}

test('verified starts exclude substitutes, reconcile the two teams and rank by ESPN player ID', () => {
  const view = report();
  assert.equal(archive.verified, 208);
  assert.equal(view.count, 175);
  assert.equal(view.ranked.reduce((n, r) => n + r.count, 0), 1750);
  assert.equal(view.ranked.some(r => r.id === 362150), false);
  assert.equal(archive.starts.some(g => g.id === 128), false);
  assert.deepEqual(view.ranked.slice(0,2), [
    { id: 368992, name: 'Pau Cubarsí', count: 121, club: 108, international: 13 },
    { id: 250465, name: 'Pedri', count: 119, club: 100, international: 19 },
  ]);
  assert.equal(view.withPlayer.goals, 55);
  assert.equal(view.withPlayer.assists, 49);
  assert.equal(view.withoutPlayer.count, 54);
  assert.equal(view.withoutPlayer.assists, 22);
  assert.equal(view.withPlayer.rating, null);
  assert.equal(report('team=international&partner=250465').withPlayer.count, 19);
  assert.equal(report('team=club&partner=250465').withPlayer.count, 100);
});

test('do not join duplicate, unknown or mismatched fixtures or conflicting assist credits', () => {
  const row = rows.find(g => g.id === 130);
  assert.ok(row);
  assert.equal(teammatesArchive([row, row]).verified, 0);
  for (const patch of [{ id: 0 }, { date: '2020-01-01' }, { opponent: 'Other' }, { team: null },
    { competition: 'Other' }, { assists: 8 }, { goals: null }, { result_score: '4-0' }]) {
    assert.equal(teammatesArchive([{ ...row, ...patch }]).verified, 0);
  }
});

test('missing ratings do not lower the average; incomplete minutes and tiny samples suppress rates', () => {
  const [a,b] = report().together;
  const players = archive.players;
  const scoped = (minutes: number | null) => teammateReport({ players, starts: [
    { ...a, rating: 8.5, minutes }, { ...b, rating: null, minutes: 30 },
  ] }, new URLSearchParams('partner=368992'));
  const view = scoped(null);
  assert.ok(view);
  assert.equal(view.withPlayer.rating, 8.5);
  assert.equal(view.withPlayer.rated, 1);
  assert.equal(view.withPlayer.per90, null);
  assert.equal(view.withoutPlayer.count, 0);
  assert.equal(view.withoutPlayer.rating, null);
  assert.equal(view.withoutPlayer.per90, null);
  assert.equal(scoped(59)?.withPlayer.per90, null);
  assert.equal(scoped(60)?.withPlayer.per90, a.goals + a.assists + b.goals + b.assists);
});

test('team, club season, international year and player filters round-trip in all languages', () => {
  const q = 'team=club&period=2025%2F26&partner=250465';
  const view = report(q);
  assert.ok(view.together.every(g => g.team === 'club' && g.period === '2025/26'));
  assert.equal(teammateParams(view.filters).toString(), q);
  assert.ok(report('period=2025').together.every(g => g.team === 'international' && g.date.startsWith('2025')));
  assert.deepEqual(report('team=club&period=2025&partner=xxx').filters, { team: 'club', period: '', competition: '', partner: '' });
  for (const lang of siteLanguages) {
    const target = localizedPath('/teammates', lang);
    assert.ok(target);
    assert.equal(canonicalPath(target), '/teammates');
    assert.equal(languageHref(target, new URLSearchParams(q + '&other=1')), target + '?' + q);
  }
});
