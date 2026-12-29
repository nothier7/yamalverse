import assert from 'node:assert/strict';
import test from 'node:test';
import actions from './backfills/fotmob-defense-actions.json' with { type: 'json' };
import fixtures from './backfills/recoveries-fotmob.json' with { type: 'json' };
import reviews from './backfills/defense-fotmob.json' with { type: 'json' };
import fbref from './backfills/blocks-fbref.json' with { type: 'json' };
import uefa from './backfills/uefa-defending.json' with { type: 'json' };

const { reports } = actions;
const byId = new Map(reports.map(row => [row.id, row]));
const count = n => Number.isSafeInteger(n) && n >= 0;

test('each FotMob defensive line belongs to one reviewed fixture with explicit counts', () => {
  const identity = ({ id, date, url }) => ({ id, date, url });
  const sample = fixtures.filter(row => row.date <= actions.through);
  assert.equal(byId.size, 208);
  assert.deepEqual(reports.map(identity), sample.map(identity));
  for (const row of reports) {
    const { tackles, interceptions, clearances, shot_blocks, defensive_actions } = row;
    assert.ok([tackles, interceptions, clearances, shot_blocks, defensive_actions].every(count));
    assert.equal(tackles + interceptions + clearances + shot_blocks, defensive_actions, 'Match #' + row.id);
  }
  for (const prior of [...reviews, ...fbref].filter(row => row.date <= actions.through)) {
    const row = byId.get(prior.id);
    assert.equal(row.date, prior.date);
    assert.equal(row.tackles, prior.tackles);
    assert.equal(row.interceptions, prior.interceptions);
  }
});

test('shot blocks belong to the defender, not a teammate or the broader FBref total', () => {
  assert.equal(actions.positiveControls.length, 6);
  for (const control of actions.positiveControls) {
    assert.ok(count(control.shot_blocks) && control.shot_blocks > 0);
    assert.notEqual(control.player_id, actions.player_id);
    assert.equal(byId.get(control.id).shot_blocks, 0);
  }
  assert.equal(fbref.find(row => row.id === 270).blocks, 3);
  assert.equal(byId.get(270).shot_blocks, 0);
  assert.ok(reports.every(row => !Object.hasOwn(row, 'blocks')));
  const missingTotals = reports.filter(row => !fbref.some(record => record.id === row.id));
  assert.equal(missingTotals.length, 85);
  assert.equal(missingTotals.reduce((sum, row) => sum + row.clearances, 0), 9);
});

test('UEFA agrees on blocks but not all clearance attempts; retain both provider counts', () => {
  const sample = uefa.filter(row => byId.has(row.id));
  assert.equal(sample.length, 62);
  const differences = [];
  for (const { id, blocks, clearances } of sample) {
    const row = byId.get(id);
    assert.equal(row.shot_blocks, blocks, 'Match #' + id);
    if (row.clearances !== clearances.attempted) differences.push([id, row.clearances, clearances.attempted]);
  }
  assert.deepEqual(differences, [[192, 1, 0], [259, 0, 1], [326, 1, 2], [329, 1, 0], [336, 1, 0]]);
});
