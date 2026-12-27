import assert from 'node:assert/strict';
import test from 'node:test';
import review from './backfills/uefa-passing-detail.json' with { type: 'json' };
import fixtures from './backfills/uefa-match-stats.json' with { type: 'json' };

const rows = review.reports;
const indexed = new Map(fixtures.filter(f => f.date <= review.through).map(f => [f.id, f]));
const split = rows.filter(r => r.backward);
const sum = (items, get) => items.reduce((n, item) => n + get(item), 0);
const count = n => Number.isSafeInteger(n) && n >= 0;
const pair = p => count(p.completed) && count(p.attempted) && p.completed <= p.attempted;

test('UEFA passing detail joins the 62 reviewed player reports, keeping absent splits unknown', () => {
  assert.equal(review.player_id, '250176450');
  assert.equal(rows.length, 62);
  assert.equal(split.length, 46);
  assert.deepEqual(rows.map(r => r.id), [...indexed.keys()].sort((a, b) => a - b));
  for (const r of rows) {
    const source = indexed.get(r.id);
    assert.equal(r.url, source.url);
    assert.ok(pair(r.cross));
    assert.equal(Boolean(r.backward), Boolean(source.forward));
    if (!source.forward) assert.deepEqual(Object.keys(r), ['id', 'url', 'cross']);
  }
  assert.equal(sum(rows, r => r.cross.completed), 50);
  assert.equal(sum(rows, r => r.cross.attempted), 187);
});

test('directional pass pairs and unmodified sparse origin bins reconcile with UEFA totals', () => {
  for (const r of split) {
    const { forward, passing } = indexed.get(r.id);
    const directions = [forward, r.backward, r.to_left, r.to_right];
    assert.ok(directions.every(pair));
    for (const key of ['attempted', 'completed']) {
      assert.equal(sum(directions, d => d[key]), passing[key], '#' + r.id);
    }
    const bins = r.passes_attempted_from_zone.split(',');
    assert.equal(bins.length, 3);
    assert.ok(bins.every(bin => /^\d*$/.test(bin)));
    assert.equal(sum(bins.filter(Boolean), Number), passing.attempted);
    assert.ok([r.delivery_into_key_play_area, r.run_solo_into_key_play_area, r.delivery_into_goal_area].every(count));
  }
  assert.equal(sum(split, r => indexed.get(r.id).passing.completed), 1385);
  assert.equal(sum(split, r => indexed.get(r.id).passing.attempted), 1722);
  assert.equal(sum(split, r => r.run_solo_into_key_play_area), 186);
  assert.equal(sum(split, r => r.delivery_into_key_play_area), 227);
  assert.equal(sum(split, r => r.delivery_into_goal_area), 14);
});

test('cross length and flank splits are independent and inconsistent splits are omitted', () => {
  assert.deepEqual(split.filter(r => !r.cross_by_length).map(r => r.id), [186, 215, 248, 305]);
  assert.deepEqual(split.filter(r => !r.cross_by_flank).map(r => r.id), [231, 240, 248, 254]);
  for (const r of split) {
    if (r.cross_by_length) {
      const { short, medium, long } = r.cross_by_length;
      assert.ok([short, medium, long].every(pair));
      for (const key of ['attempted', 'completed']) {
        assert.equal(short[key] + medium[key] + long[key], r.cross[key]);
      }
    }
    if (r.cross_by_flank) {
      const { left, right } = r.cross_by_flank;
      assert.ok(count(left) && count(right));
      assert.equal(left + right, r.cross.attempted);
    }
  }
});
