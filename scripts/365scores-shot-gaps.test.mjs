import assert from 'node:assert/strict';
import test from 'node:test';
import source from './backfills/365scores-shot-gaps.json' with { type: 'json' };
import coverage from './backfills/fotmob-shot-events.json' with { type: 'json' };
import gaps from './backfills/shot-gaps.json' with { type: 'json' };
import expected from '../docs/backfills/expected-review.json' with { type: 'json' };

test('365Scores shot evidence covers nine missing maps without assigning FotMob values', () => {
  const reports = source.reports;
  assert.equal(source.provider, '365Scores');
  assert.equal(source.athleteId, 131182);
  assert.equal(source.memberId, 67787784);
  assert.deepEqual(reports.map(r => r.id), [158,159,172,173,185,217,218,300,301]);
  assert.equal(new Set(reports.map(r => r.gameId)).size, 9);
  for (const r of reports) {
    const match = coverage.reports.find(m => m.id === r.id);
    assert.ok(match);
    for (const k of ['date', 'team', 'opponent', 'score']) assert.equal(r[k], match[k]);
    assert.equal(r.competitionId, { 'Supercopa de Espana': 15, 'Friendlies (M)': 570, Friendly: 570 }[match.competition]);
    assert.equal(match.shots, null);
    assert.equal(match.expected_goals, null);
    assert.equal(r.shots.length, match.total_shots);
    assert.equal(r.lineup.shots, match.total_shots);
    assert.equal(r.lineup.goals, match.goals);
    assert.equal(r.lineup.assists, expected.find(m => m.id === r.id).fotmob.assists);
    assert.equal(r.shots.filter(s => s.result === 'Goal').length, match.goals);
    assert.equal(r.url, 'https://webws.365scores.com/web/game/?appTypeId=5&langId=1&timezoneName=UTC&userCountryId=1&gameId=' + r.gameId);
    for (const field of ['xg', 'npxg', 'xa', 'fotmob_xg']) assert.ok(!(field in r));
  }
  assert.deepEqual(reports.map(r => r.lineup.xg), [0.13, 0.02, 0.02, 0.24, 0.02, 0.76, 0.48, 0.07, 0.05]);
  assert.deepEqual(reports.map(r => r.lineup.xa), [0.32, 0.01, 0.03, 0.1, 1.4, 0.04, 0.02, 0.16, 0.31]);
  assert.deepEqual(reports.map(r => r.lineup.xgot), [0.27, 0.02, null, null, null, 0.72, 0.92, null, null]);
});

test('shot minutes, body parts and results match the independent ESPN or LaLiga commentary', () => {
  const outcomes = { Goal: 'goal', Saved: 'saved', Blocked: 'blocked', Missed: 'miss', Post: 'post' };
  const keys = new Set();
  for (const r of source.reports) {
    const log = gaps.reports.find(m => m.id === r.id);
    assert.equal(log.shots.length, r.shots.length);
    for (const [i, s] of r.shots.entries()) {
      const play = log.shots[i];
      assert.ok(!keys.has(s.key) && s.key.endsWith(String(r.gameId)));
      keys.add(s.key);
      // LaLiga gives only the base minute on #218's 45+4 attempt.
      const added = r.id === 218 && play.minute === 45 ? 4 : play.added;
      assert.equal(s.time, String(play.minute) + (added ? ' + ' + added : '') + "'");
      assert.equal(outcomes[s.result], play.result);
      assert.equal(s.bodyPart, play.part === 'left' ? 'Left foot' : 'Right Foot');
      for (const v of [s.line, s.side]) assert.ok(Number.isFinite(v) && v >= 0 && v <= 100);
      for (const v of [s.xg, s.xgot].filter(v => v !== '-')) assert.match(v, /^(0\.\d{2}|1\.00)$/);
      assert.notEqual(s.xg, '-');
    }
  }
  assert.equal(keys.size, 16);
  const shots = source.reports.flatMap(r => r.shots);
  assert.equal(shots.filter(s => s.xgot === '-').length, 6);
  assert.equal(shots.filter(s => s.xgot === '0.00').length, 4);
});
