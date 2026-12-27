import assert from 'node:assert/strict';
import test from 'node:test';
import maps from './backfills/365scores-shot-gaps.json' with { type: 'json' };
import targets from './backfills/365scores-goal-placement.json' with { type: 'json' };
import lineups from './backfills/365scores-keepers.json' with { type: 'json' };
import commentary from './backfills/shot-gaps.json' with { type: 'json' };
import sequences from './backfills/score-sequences.json' with { type: 'json' };
import matches from './backfills/fotmob-shot-events.json' with { type: 'json' };
import keepers from './backfills/fotmob-keepers.json' with { type: 'json' };

test('link exactly the six on-target shots, in order, to four opposition lineups', () => {
  const reports = lineups.reports;
  assert.equal(lineups.provider, maps.provider);
  assert.deepEqual(reports.map(r => r.id), [158, 159, 217, 218]);
  const actual = reports.flatMap(r => r.shots.map(s => [r.id, s.key, s.time, s.result]));
  const expected = maps.reports.flatMap(r => r.shots
    .filter(s => s.result === 'Goal' || s.result === 'Saved')
    .map(s => [r.id, s.key, s.time, s.result]));
  assert.deepEqual(actual, expected);
  assert.deepEqual(actual.map(([id, key]) => [id, key]), targets.placements.map(p => [p.id, p.key]));
  assert.equal(new Set(actual.map(s => s[1])).size, 6);
  assert.equal(actual.filter(s => s[3] === 'Saved').length, 3);
  for (const r of reports) {
    const map = maps.reports.find(m => m.id === r.id);
    const log = commentary.reports.find(m => m.id === r.id);
    const es = sequences.reports.find(m => m.id === r.id);
    const fm = matches.reports.find(m => m.id === r.id);
    for (const match of [map, log, es, fm]) {
      for (const key of ['team', 'date', 'opponent', 'score']) assert.equal(r[key], match[key]);
    }
    assert.equal(r.gameId, map.gameId);
    assert.equal(r.url, map.url);
    assert.equal(r.espn.url, es.url);
    assert.equal(r.fotmob.url, fm.url);
    assert.equal(fm.shots, null);
    assert.equal(fm.ShotsOnTarget, r.shots.length);
    assert.equal(r.keeper.name, log.opposingStarter.name);
    assert.deepEqual(r.shots.map(s => [s.time, s.result.toLowerCase()]),
      log.shots.filter(s => ['goal', 'saved'].includes(s.result))
        .map(s => [s.minute + (s.added ? ' + ' + s.added : '') + "'", s.result]));
  }
});

test('different Madrid keepers in each final, full match coverage and no duplicated scoring credits', () => {
  assert.deepEqual(lineups.reports.map(({ keeper, espn, fotmob }) =>
    [keeper.name, keeper.competitorId, keeper.memberId, keeper.athleteId, espn.athleteId, fotmob.keeperId]), [
    ['Sergio Herrera', 143, 3140741, 44731, '191360', 683762],
    ['Andriy Lunin', 131, 3171745, 48804, '257237', 800882],
    ['Unai Simón', 144, 987911, 46961, '222375', 660625],
    ['Thibaut Courtois', 131, 211012, 826, '134283', 170323],
  ]);
  for (const { id, keeper, espn, fotmob, shots } of lineups.reports) {
    assert.equal(keeper.minutes, 90);
    assert.equal(keeper.minutes, fotmob.minutes);
    assert.equal(espn.starter, true);
    assert.equal(espn.subbedOut, false);
    assert.equal(keeper.saves, espn.saves);
    assert.equal(keeper.saves, fotmob.saves);
    assert.ok(keeper.saves >= shots.filter(s => s.result === 'Saved').length);
    const known = keepers.reports.find(m => m.id === id);
    const goals = shots.filter(s => s.result === 'Goal');
    assert.deepEqual(goals.map(s => s.fotmobGoalId), known?.goals ?? []);
    if (known) assert.equal(fotmob.keeperId, known.keeperId);
  }
});
