import assert from 'node:assert/strict';
import test from 'node:test';
import { worldCupMoments } from '../src/app/competitions/worldCupMoments.ts';
import movement from './backfills/fifa-movement.json' with { type: 'json' };

// FIFA Physical Data, Spain #19. Zones are 0–7, 7–15, 15–20, 20–25 and 25+ km/h.
// FIFA counts high speed runs in zone 3 and sprints across zones 4 and 5.
function verify(row) {
  const report = worldCupMoments.find(m => m.id === row.id)?.fifa;
  assert.equal(row.document, report?.document, 'FIFA document');
  assert.equal(row.page, report.speedPage, 'Physical Data page');
  const bands = [row.zone1_m, row.zone2_m, row.zone3_m, row.zone4_m, row.zone5_m];
  assert.ok(bands.every(n => Number.isFinite(n) && n >= 0), 'Missing speed band');
  assert.ok(Number.isSafeInteger(row.high_speed_runs) && row.high_speed_runs >= 0);
  // Independent one-decimal measurements can differ by a tenth of a metre.
  const tenths = bands.reduce((total, n) => total + Math.round(n * 10), 0);
  assert.ok(Math.abs(tenths - Math.round(report.metres * 10)) <= 1, 'Distance mismatch');
}

test('eight FIFA reports reconcile to their own movement bands and source pages', () => {
  assert.equal(movement.length, 8);
  assert.equal(new Set(movement.map(r => r.id)).size, 8);
  for (const row of movement) verify(row);
  assert.equal(movement.reduce((sum, r) => sum + r.high_speed_runs, 0), 559);
  assert.equal(Math.round(movement.reduce((sum, r) => sum + r.zone5_m, 0) * 10), 15399);
  const belgium = movement.find(r => r.id === 312);
  assert.throws(() => verify({ ...belgium, page: 51 }), /Physical Data page/);
  assert.throws(() => verify({ ...belgium, zone3_m: null }), /Missing speed band/);
  assert.throws(() => verify({ ...belgium, zone3_m: 0 }), /Distance mismatch/);
});
