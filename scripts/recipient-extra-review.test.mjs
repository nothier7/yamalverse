import assert from 'node:assert/strict';
import test from 'node:test';
import { reconcile } from './collect-recipient-extra-review.mjs';
import ledger from './backfills/recipient-big-chances.json' with { type: 'json' };
import extra from './backfills/recipient-extra-review.json' with { type: 'json' };

const source = new Map(ledger.reports.map(r => [r.id, r]));
const review = new Map(extra.reports.map(r => [r.id, r]));

test('period and team constraints reproduce every supplemental classification in both directions', () => {
  assert.equal(extra.through, ledger.through);
  const controls = new Set([139, 198, 215, 305, 313, 315]);
  assert.equal(review.size, 124);
  assert.deepEqual(extra.reports.map(r => r.id), ledger.reports.filter(r =>
    r.source === 'FotMob' && (controls.has(r.id) || r.shots.some(s => s.bigChance === null))).map(r => r.id));
  for (const reverse of [false, true]) {
    let visits = 0;
    for (const row of reverse ? ledger.reports.toReversed() : ledger.reports) {
      const shots = reverse ? row.shots.toReversed() : row.shots;
      visits += shots.length;
      const details = review.get(row.id);
      if (!details) continue;
      assert.equal(details.url, row.url);
      assert.deepEqual(reconcile({ ...row, shots }, details), details.shots, 'match #' + row.id);
      for (const shot of details.shots) {
        const original = shots.find(s => s.link === shot.link && s.event === shot.event);
        assert.equal(original.bigChance, null);
        if (shot.bigChance) assert.ok(shot.link.startsWith('goal:'));
      }
    }
    assert.equal(visits, 380);
  }
  const all = extra.reports.flatMap(r => r.shots);
  assert.equal(all.length, 188);
  assert.equal(all.filter(s => s.bigChance).length, 23);
  assert.equal(extra.reports.filter(r => r.shots.length).length, 105);
});

test('missing squad counts, unbalanced periods and incomplete goal maps cannot force unearned flags', () => {
  const row = source.get(146);
  const report = review.get(146);
  assert.throws(() => reconcile(row, { ...report, missed: [] }));
  assert.throws(() => reconcile(row, { ...report, periods: [] }));
  assert.equal(report.shots.find(s => s.event === 2614867943).bigChance, false);
  assert.ok(!report.shots.some(s => s.event === 2614844825));
  assert.ok(!review.get(324).shots.some(s => s.event === 2970890597));
});
