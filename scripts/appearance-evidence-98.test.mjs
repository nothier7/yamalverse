import assert from 'node:assert/strict';
import test from 'node:test';
import evidence from './backfills/appearance-evidence-98.json' with { type: 'json' };
import porto from './backfills/advanced-020.json' with { type: 'json' };
import osasuna from './backfills/advanced-016.json' with { type: 'json' };
import recoveries from './backfills/recoveries-fotmob.json' with { type: 'json' };
import finalThird from './backfills/365scores-final-third-gaps.json' with { type: 'json' };
import shots from './backfills/365scores-shot-gaps.json' with { type: 'json' };

const archive = [...porto, ...osasuna];
const sources = [...finalThird.reports, ...shots.reports];

test('ground duel evidence matches the same player and fixtures in both source indexes', () => {
  assert.equal(evidence.fotmobPlayerId, 1467236);
  assert.equal(evidence.athleteId, shots.athleteId);
  assert.equal(evidence.memberId, shots.memberId);
  assert.deepEqual(evidence.reports.map(row => row.id), [151, 158]);
  for (const row of evidence.reports) {
    const fotmob = recoveries.find(r => r.id === row.id);
    const scores = sources.find(r => r.id === row.id);
    const match = archive.find(r => r.id === row.id);
    for (const key of ['team', 'date', 'opponent', 'score']) {
      assert.equal(row[key], fotmob[key]);
      assert.equal(row[key], scores[key]);
      assert.equal(row[key], match[key]);
    }
    assert.equal(row.fotmob.url, fotmob.url);
    assert.equal(row['365scores'].url, scores.url);
    assert.equal(row.sofascoreEvidence, match.quotedBy[0].url);
  }
});

test('ground and aerial fractions reconcile within FotMob, not across all-duel definitions', () => {
  const conflicts = [];
  for (const row of evidence.reports) {
    const { ground_duels_won: ground, aerials_won: air, duel_won, duel_lost } = row.fotmob;
    for (const fraction of [ground, air]) {
      assert.ok(Number.isSafeInteger(fraction.total) && Number.isSafeInteger(fraction.value));
      assert.ok(fraction.total >= fraction.value && fraction.value >= 0);
    }
    assert.equal(ground.value + air.value, duel_won);
    assert.equal(ground.total + air.total, duel_won + duel_lost);
    assert.deepEqual(air, { value: 0, total: 0 });
    assert.equal(row['365scores'].groundDuelsWon, ground.value + '/' + ground.total + ' (' +
      Math.round(100 * ground.value / ground.total) + '%)');
    const stats = archive.find(r => r.id === row.id).stats;
    assert.equal(duel_won, stats.duels_won);
    if (duel_won + duel_lost !== stats.duels_attempted) {
      conflicts.push([row.id, duel_won + duel_lost, stats.duels_attempted]);
    }
    for (const key of ['stats', 'rating', 'big_chances_created']) assert.ok(!(key in row));
  }
  assert.deepEqual(conflicts, [[158, 8, 9]]);
});
