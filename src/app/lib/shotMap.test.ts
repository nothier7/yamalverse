import test from 'node:test';
import assert from 'node:assert/strict';
import archive from '../../../scripts/backfills/fotmob-possession.json' with { type: 'json' };
import type { MatchLogRow } from './queries/getMatchLog';
import { chartQuery, hasShotMap, onTarget, shotHref, shotImage, shotParams, shotReport, shotSource } from './shotMap.ts';
import { languageHref } from './locale.ts';
import { siteLanguages } from './siteLanguages.ts';
import { posterPresets, shotPosterFile, validPoster } from './shotPosterArchive.ts';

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

test('public shot poster slots separate locale, aspect, filters and corrections', () => {
  const files = new Set<string>();
  for (const query of posterPresets) {
    const report = run(query);
    for (const locale of siteLanguages) for (const square of [false, true]) {
      const file = shotPosterFile(report, locale, square);
      assert.ok(file);
      assert.match(file, /^[a-f0-9]{16}\.png$/);
      assert.equal(shotPosterFile(structuredClone(report), locale, square), file);
      files.add(file);
    }
  }
  assert.equal(files.size, 50);
  for (const q of ['fixture=246','part=head','provider=365scores']) {
    assert.equal(shotPosterFile(run(q), 'en', false), null);
  }
  const report = run();
  const initial = shotPosterFile(report, 'en', false);
  report.visible[0].x++;
  assert.notEqual(shotPosterFile(report, 'en', false), initial);
  assert.equal(shotPosterFile({ ...report, covered: 0 }, 'en', false), null);
  assert.equal(validPoster(Buffer.alloc(1), false), false);
});

test('shot maps reconcile to the reviewed fixtures and exclude blocked attempts from goal placement', () => {
  const pitch = shotReport(games.toReversed(), new URLSearchParams('provider=fotmob'));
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
  const goal = run('view=goal&provider=fotmob');
  assert.equal(goal.visible.length, 238);
  assert.deepEqual(goal.visible, pitch.visible.filter(onTarget));
  assert.deepEqual(goal.summary, pitch.summary);
  assert.equal(goal.visible.filter(s => s.xgot === null).length, 1);
  assert.equal(run('view=goal&goals=1&provider=fotmob').visible.length, 72);
});

test('body part and goals-only controls filter points without shrinking the comparison denominators', () => {
  const pitch = run();
  for (const [part, attempts, target, goals] of [
    ['left',641,228,70], ['right',46,16,5], ['head',4,0,0],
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
  const empty = run('fixture=129'), missing = run('fixture=158&provider=fotmob');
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
  const query = 'team=club&period=season%3A2024%2F25&competition=Champions+Lg&fixture=246&view=goal&part=left&goals=1&provider=fotmob';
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
  for (const query of ['goals=2', 'part=arm', 'part=left&part=right', 'team=both', 'fixture=0', 'view=miss', 'provider=other', 'provider=365scores&provider=fotmob',
    'format=tall', 'locale=en&locale=fr', 'xg=10', 'period=', 'competition=' + 'x'.repeat(220)]) {
    assert.equal(chartQuery(new URLSearchParams(query)), null, query);
  }
});

test('the explorer covers all appearances in chronological order without duplicating a shot or changing the FotMob series', () => {
  const pitch = shotReport(games.toReversed(), new URLSearchParams());
  const extra = run('provider=365scores'), original = run('provider=fotmob');
  assert.equal(pitch.covered, 208);
  assert.equal(pitch.sources, 'FotMob + 365Scores');
  assert.deepEqual(pitch.summary, { attempts: 691, target: 244, goals: 75, conversion: 75 / 691 });
  assert.equal(new Set(pitch.visible.map(s => s.id)).size, 691);
  assert.deepEqual(pitch.visible.filter(s => s.provider === 'FotMob'), original.visible);
  assert.deepEqual(pitch.visible.filter(s => s.provider === '365Scores'), extra.visible);
  assert.deepEqual(extra.summary, { attempts: 16, target: 6, goals: 3, conversion: 3 / 16 });
  assert.equal(extra.covered, 9);
  assert.ok(pitch.games.every(hasShotMap));
  assert.ok(pitch.games.every((g, i, a) => !i || a[i-1].date < g.date));
  assert.equal(run('view=goal&goals=1').visible.length, 75);
  assert.equal(run('view=goal&provider=365scores').visible.length, 6);
  assert.equal(run('provider=365scores&team=international').covered, 5);
  for (const g of pitch.games) {
    const f = run('fixture=' + g.id);
    const map = shotSource(g);
    assert.ok(map);
    assert.equal(f.covered, 1);
    assert.equal(f.sources, map.shots === null ? '365Scores' : 'FotMob');
    assert.equal(f.summary.goals, map.goals);
    assert.equal(f.summary.attempts, map.shots?.length ?? map.total_shots);
  }
});

test('a supplemental goal retains its source, coordinates and URL, but cannot match by id alone', () => {
  const query = 'fixture=218&view=goal&part=left&goals=1&provider=365scores';
  const report = run(query);
  assert.equal(report.sources, '365Scores');
  assert.match(report.source ?? '', /365scores.com.*gameId=4340087$/);
  assert.equal(report.visible.length, 1);
  assert.equal(report.visible[0].minute, '22′');
  assert.equal(report.visible[0].xg, 0.42);
  assert.equal(report.visible[0].xgot, 0.84);
  assert.equal(shotParams(report.filters).toString(), query);
  for (const locale of siteLanguages) {
    const href = shotHref(locale, report.filters);
    assert.equal(languageHref(href.split('?')[0], new URLSearchParams(query)), href);
    for (const square of [true, false]) {
      const url = new URL(shotImage(locale, report.filters, square), 'https://www.yamalverse.com');
      assert.equal(chartQuery(url.searchParams)?.toString(), query);
    }
  }
  assert.ok(report.fixture);
  for (const diff of [{ opponent: 'Inter' }, { competition: 'La Liga' }, { result_score: '2-5' }, { team: 'Spain' }]) {
    assert.equal(hasShotMap({ ...report.fixture, ...diff }), false);
  }
  assert.equal(run('fixture=129&provider=365scores').covered, 0);
});
