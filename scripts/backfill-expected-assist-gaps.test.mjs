import assert from 'node:assert/strict';
import test from 'node:test';
import expected from '../docs/backfills/expected-review.json' with { type: 'json' };
import possession from './backfills/fotmob-possession.json' with { type: 'json' };
import shots from './backfills/365scores-shot-gaps.json' with { type: 'json' };
import source from './backfills/365scores-expected-assist-gaps.json' with { type: 'json' };

test('365Scores xA evidence covers exactly the 13 FotMob gaps without duplicating shot reports', () => {
  const missing = expected.filter(r => r.fotmob.xa === null && r.date <= source.through);
  const reports = [...shots.reports, ...source.reports];
  assert.equal(missing.length, 13);
  assert.deepEqual(reports.map(r => r.id).sort((a, b) => a - b), missing.map(r => r.id));
  assert.equal(new Set(reports.map(r => r.gameId)).size, reports.length);
  for (const r of reports) assert.ok(Number.isFinite(r.lineup.xa) && r.lineup.xa >= 0);
});

test('the four published zeroes have fixture checks and positive controls from the same lineups', () => {
  for (const key of ['provider', 'athleteId', 'memberId']) assert.equal(source[key], shots[key]);
  assert.equal(source.statType, 78);
  assert.deepEqual(source.reports.map(r => r.id), [145, 151, 152, 279]);
  for (const r of source.reports) {
    const match = expected.find(m => m.id === r.id);
    for (const key of ['date', 'team', 'opponent', 'score', 'competition']) assert.equal(r[key], match[key]);
    assert.equal(r.teamId, 132);
    assert.equal(r.competitionId, { 'La Liga': 11, 'Champions Lg': 572, 'Supercopa de Espana': 15 }[r.competition]);
    assert.equal(r.url, 'https://webws.365scores.com/web/game/?appTypeId=5&langId=1&timezoneName=UTC&userCountryId=1&gameId=' + r.gameId);
    assert.equal(r.lineup.touches, possession.find(m => m.id === r.id).touches);
    assert.equal(r.lineup.shots, match.archive.shots_total);
    assert.equal(r.lineup.goals, match.archive.goals);
    assert.equal(r.lineup.assists, match.archive.assists);
    assert.equal(r.lineup.xa, 0);
    assert.notEqual(r.positiveControl.memberId, source.memberId);
    assert.ok(Number.isFinite(r.positiveControl.value) && r.positiveControl.value > 0);
  }
});
