import assert from 'node:assert/strict';
import test from 'node:test';
import { presentMatchStats } from './matchConfidence.ts';

const zeros = { touches: 0, xg: 0, npxg: 0, xa: 0 };

test('the historical review applies to specific stats, never a whole match', () => {
  assert.deepEqual(presentMatchStats({ id: 149, ...zeros }), { ...zeros, touches: null });
  assert.deepEqual(presentMatchStats({ id: 169, ...zeros }), { ...zeros, xg: null, npxg: null });
  for (const id of [173, 185]) {
    assert.deepEqual(presentMatchStats({ id, ...zeros }), { touches: null, xg: null, npxg: null, xa: null });
  }
  assert.deepEqual(presentMatchStats({ id: 245, ...zeros }), { touches: 0, xg: null, npxg: null, xa: null });
  assert.deepEqual(presentMatchStats({ id: 132, ...zeros }), zeros);
  assert.deepEqual(presentMatchStats({ id: 350, ...zeros }), zeros);
});

test('backfills appear independently without changing the archive row or converting null to zero', () => {
  const row = Object.freeze({ id: 133, touches: 44, xg: 0.08, npxg: 0, xa: null });
  assert.deepEqual(presentMatchStats(row), { touches: 44, xg: 0.08, npxg: null, xa: null });
  assert.deepEqual(presentMatchStats({ ...row, id: 238, npxg: 0.08, xa: 0.14 }),
    { touches: 44, xg: 0.08, npxg: 0.08, xa: 0.14 });
  assert.equal(row.npxg, 0);
});

test('an archived penalty cannot count toward non-penalty xG', () => {
  for (const id of [263, 273, 289, 294, 297, 306]) {
    const row = { id, ...zeros, xg: 0.95, npxg: 0.95 };
    assert.equal(presentMatchStats(row).npxg, null);
    assert.equal(presentMatchStats({ ...row, npxg: 0.16 }).npxg, 0.16);
    assert.equal(presentMatchStats({ ...row, id: 400 }).npxg, 0.95);
  }
});
