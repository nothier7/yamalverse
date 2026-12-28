import assert from 'node:assert/strict';
import test from 'node:test';
import observations from '../../../docs/backfills/expected-review.json' with { type: 'json' };
import { assistExpectation } from './assistExpectation.ts';
import { buildChanceCreationReport } from './chanceCreation.ts';
import { canShareChances, chanceShareMetadata } from './chanceShare.ts';
import { siteLanguages } from './siteLanguages.ts';

const rows = observations.map(r => {
  const year = Number(r.date.slice(0, 4)) - Number(r.date.slice(5, 7) < '08');
  return { id: r.id, date: r.date, opponent: r.opponent, team: r.team, result_score: r.score,
    competition: r.competition, assists: r.archive.assists, goals: r.archive.goals,
    season: r.team === 'Barcelona' ? year + '/' + String(year + 1).slice(-2) : null,
    expected_source_url: r.url, fotmob_xa: r.fotmob.xa };
});
const view = 'expected';
const full = buildChanceCreationReport(rows, { view });

test('competition rows partition exactly the matches with FotMob xA, including games with no chance event', () => {
  const result = full.expected;
  assert.ok(result?.kind === 'xa');
  assert.deepEqual(result, buildChanceCreationReport(rows.toReversed(), { view }).expected);
  assert.deepEqual([rows.length, full.covered, full.shots.length, result.matches, result.actual, result.estimate, result.difference],
    [208, 208, 380, 195, 70, 60.44, 9.56]);
  assert.deepEqual(result.rows.map(r => r.games).flat().map(g => g.id).sort(),
    rows.filter(r => r.fotmob_xa != null).map(r => r.id).sort());
  const [top] = result.rows;
  assert.deepEqual([top.label, top.matches, top.actual, top.estimate, top.difference], ['La Liga', 114, 40, 34.55, 5.45]);
  for (const [team, matches, actual, estimate] of [['club', 162, 60, 51.13], ['spain', 33, 10, 9.31]] as const) {
    const part = buildChanceCreationReport(rows, { view, team }).expected;
    assert.ok(part);
    assert.deepEqual([part.matches, part.actual, part.estimate], [matches, actual, estimate]);
  }
  assert.equal(buildChanceCreationReport(rows, { view, competition: 'La Liga' }).expected?.dimension, 'period');
  assert.equal(buildChanceCreationReport(rows, { view, competition: 'La Liga', period: '2025-26' }).expected?.dimension, 'month');
});

test('missing observations are not zeroes; duplicates, invalid sources and legacy estimates do not count', () => {
  const [one] = rows;
  const zero = { ...one, fotmob_xa: 0, assists: 0 };
  const match = buildChanceCreationReport([zero], { view });
  assert.equal(match.chances, 0);
  assert.deepEqual([match.expected?.matches, match.expected?.actual, match.expected?.estimate], [1, 0, 0]);
  assert.ok(canShareChances(match));
  assert.equal(assistExpectation([one, one], []), null);
  for (const edit of [{ assists: null }, { assists: -1 }, { assists: 0.5 }, { fotmob_xa: NaN },
    { expected_source_url: null }, { expected_source_url: one.expected_source_url.replace('1467236', '1') },
    { fotmob_xa: -1 }, { fotmob_xa: null, xa: 0.9 }]) {
    const report = buildChanceCreationReport([{ ...one, ...edit }], { view });
    assert.equal(report.expected, null);
    assert.equal(canShareChances(report), false);
  }
});

test('all 45 teammate filters compare the selected goals and shot xG within one provider at a time', () => {
  assert.equal(full.players.length, 45);
  for (const { id, slug } of full.players) {
    const query = { view, player: slug };
    const report = buildChanceCreationReport(rows, query);
    const group = report.expected;
    assert.ok(group?.kind === 'xg');
    assert.deepEqual(group, buildChanceCreationReport(rows.toReversed(), query).expected);
    assert.deepEqual(group, assistExpectation(rows.map(r => ({ ...r, fotmob_xa: null })), full.shots.toReversed(), id));
    assert.equal(group.excluded, 0);
    assert.equal(group.others.length + 1, new Set(report.shots.map(s => s.model)).size);
    for (const data of [group, ...group.others]) {
      const shots = full.shots.filter(s => s.model === data.model && s.player === id);
      assert.equal(data.matches, new Set(shots.map(s => s.match)).size);
      assert.equal(data.shots, shots.length);
      assert.equal(data.actual, shots.filter(s => s.outcome === 'goals').length);
      assert.ok(Math.abs(data.estimate - shots.reduce((n, s) => n + Number(s.xg), 0)) < 1e-9);
    }
    assert.ok(canShareChances(report));
  }
  assert.equal(buildChanceCreationReport(rows, { view, player: 'nacho' }).expected?.model, '365Scores');
  const [shot] = full.shots;
  assert.equal(assistExpectation(rows, [{ ...shot, xg: null }], shot.player), null);
  assert.equal(assistExpectation(rows, [shot, shot], shot.player), null);
  assert.equal(assistExpectation(rows, [shot], -1), null);
});

test('localized previews distinguish Yamal’s xA from a teammate’s xG', () => {
  const mate = buildChanceCreationReport(rows, { view, player: 'raphinha' });
  for (const locale of siteLanguages) {
    const [teamImage] = chanceShareMetadata(locale, full).openGraph.images;
    const [playerImage] = chanceShareMetadata(locale, mate).openGraph.images;
    assert.ok('alt' in teamImage && /195\/208.*70.*xA: 60[.,]44/.test(teamImage.alt));
    assert.ok('alt' in playerImage && /Raphinha.*54.*13.*xG: 13[.,]13/.test(playerImage.alt));
  }
});
