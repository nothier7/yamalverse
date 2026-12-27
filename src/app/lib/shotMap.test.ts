import test from 'node:test';
import assert from 'node:assert/strict';
import archive from '../../../scripts/backfills/fotmob-possession.json' with { type: 'json' };
import type { MatchLogRow } from './queries/getMatchLog';
import { chartQuery, onTarget, shotHref, shotImage, shotParams, shotReport, shotSource } from './shotMap.ts';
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

const run = (query = '') => shotReport(games, new URLSearchParams(query));

test('shot maps reconcile to the reviewed fixtures and exclude blocked attempts from goal placement', () => {
  const pitch = shotReport(games.toReversed(), new URLSearchParams());
  assert.deepEqual([pitch.count, pitch.covered, pitch.visible.length], [208, 199, 675]);
  assert.deepEqual(pitch.summary, { attempts: 675, target: 238, goals: 72, conversion: 72 / 675 });
  assert.equal(pitch.visible.filter(s => s.result === 'blocked').length, 197);
  assert.equal(new Set(pitch.visible.map(s => s.id)).size, 675);
  const shotTypes = new Set<string>();
  let flaggedButBlocked = 0;
  for (const game of games) {
    for (const event of shotSource(game)?.shots ?? []) {
      shotTypes.add(event.shotType);
      if (event.isBlocked && event.isOnTarget) flaggedButBlocked++;
    }
  }
  assert.deepEqual(shotTypes, new Set(['LeftFoot', 'RightFoot', 'Header']));
  assert.equal(flaggedButBlocked, 196);
  assert.ok(pitch.visible.every((shot, i) => !i || pitch.visible[i-1].date <= shot.date));
  const goal = run('view=goal');
  assert.equal(goal.visible.length, 238);
  assert.deepEqual(goal.visible, pitch.visible.filter(onTarget));
  assert.deepEqual(goal.summary, pitch.summary);
  assert.equal(goal.visible.filter(s => s.xgot === null).length, 1);
  assert.equal(run('view=goal&goals=1').visible.length, 72);
});

test('body part and goals-only controls filter points without shrinking the comparison denominators', () => {
  const pitch = run();
  for (const [part, attempts, target, goals] of [
    ['left',625,222,67], ['right',46,16,5], ['head',4,0,0],
  ] as const) {
    const report = run('part=' + part + '&goals=1');
    assert.deepEqual(report.summary, { attempts, target, goals, conversion: goals / attempts });
    assert.deepEqual(report.distribution, pitch.distribution);
    assert.deepEqual(report.overall, pitch.overall);
    assert.equal(report.visible.length, goals);
    assert.ok(report.visible.every(s => s.part === part && s.result === 'goal'));
    assert.equal(run('part=' + part + '&view=goal').visible.length, target);
  }
});

test('empty maps, missing maps and mismatched identities remain distinct', () => {
  const empty = run('fixture=129'), missing = run('fixture=158');
  assert.equal(empty.covered, 1);
  assert.ok(empty.source);
  assert.equal(missing.covered, 0);
  assert.equal(missing.source, undefined);
  for (const report of [empty, missing]) {
    assert.equal(report.count, 1);
    assert.equal(report.summary.conversion, null);
    assert.deepEqual(report.visible, []);
  }
  for (const game of games) assert.ok(shotSource(game));
  for (const diff of [{ date: '2000-01-01' }, { team: null }, { opponent: null }, { result_score: '8–9' },
    { competition: 'Unknown' }, { id: -1 }]) assert.equal(shotSource({ ...games[0], ...diff }), null);
});

test('club and international scopes persist through page, language and share-image links', () => {
  const query = 'team=club&period=season%3A2024%2F25&competition=Champions+Lg&fixture=246&view=goal&part=left&goals=1';
  const report = run(query);
  assert.equal(report.visible.length, 1);
  assert.equal(report.visible[0].minute, '24′');
  assert.equal(report.visible[0].opponent, 'Inter');
  assert.equal(report.summary.attempts, 6);
  assert.equal(shotParams(report.filters).toString(), query);
  for (const locale of siteLanguages) {
    const href = shotHref(locale, report.filters);
    const path = href.split('?')[0];
    assert.equal(languageHref(path, new URLSearchParams(query + '&utm_source=copy')), href);
    for (const square of [true, false]) {
      const url = new URL(shotImage(locale, report.filters, square), 'https://www.yamalverse.com');
      assert.equal(url.searchParams.get('locale'), locale);
      assert.equal(url.searchParams.get('format'), square ? 'square' : null);
      assert.equal(chartQuery(url.searchParams)?.toString(), query);
    }
  }
  const spain = run('team=international&period=year%3A2024&fixture=246');
  assert.equal(spain.filters.fixture, null);
  assert.equal(spain.filters.period, 'year:2024');
  assert.ok(spain.games.length && spain.games.every(g => g.team === 'Spain' && g.year === 2024));
});

test('forged shot counts, duplicate values and invalid chart options are rejected', () => {
  for (const query of ['goals=2', 'part=arm', 'part=left&part=right', 'team=both', 'fixture=0', 'view=miss',
    'format=tall', 'locale=en&locale=fr', 'xg=10', 'period=', 'competition=' + 'x'.repeat(220)]) {
    assert.equal(chartQuery(new URLSearchParams(query)), null, query);
  }
});
