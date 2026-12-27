import assert from 'node:assert/strict';
import test from 'node:test';
import archive from './backfills/fifa-movement-leaders.json' with { type: 'json' };
import progression from './backfills/fifa-progression.json' with { type: 'json' };
import networks from './backfills/fifa-pass-partners.json' with { type: 'json' };

const { reports } = archive;
const types = ['in_front', 'in_between', 'out_to_in', 'in_to_out', 'in_behind'];
const thirds = ['final', 'middle', 'defensive'];
const sum = numbers => numbers.reduce((a, b) => a + b, 0);

test('Spain movement leaders use the correct reports, shirts and individual offer counts', () => {
  assert.deepEqual([archive.provider, archive.team, archive.player, archive.shirt, reports.length],
    ['FIFA', 'Spain', 'Lamine Yamal', 19, 8]);
  const sole = [];
  const shared = [];
  for (const [i, { id, date, opponent, source, page, offersPage, leaders }] of reports.entries()) {
    const match = networks.reports[i];
    const { offers } = progression[i];
    assert.deepEqual([id, date, opponent, source], [match.id, match.date, match.opponent, match.source]);
    assert.deepEqual([id, source, offersPage], [progression[i].id, progression[i].source, offers.page]);
    assert.equal(page, id === 312 ? 22 : 23);
    assert.deepEqual(Object.keys(leaders).sort(), [...types].sort());
    for (const type of types) {
      const { shown, count, tiedWith } = leaders[type];
      const shirts = [shown, ...tiedWith];
      assert.equal(new Set(shirts).size, shirts.length);
      for (const shirt of shirts) {
        assert.ok(Number.isInteger(shirt) && (shirt === 19 || Object.hasOwn(match.sent, shirt)));
      }
      assert.ok(Number.isSafeInteger(count) && count >= offers.movement[type]);
      assert.equal(shirts.includes(19), offers.movement[type] === count);
      if (shirts.includes(19)) {
        if (tiedWith.length) shared.push([id, type, shirts]);
        else sole.push([id, type]);
      }
    }
  }
  assert.deepEqual(sole, [[310, 'out_to_in'], [310, 'in_behind'], [312, 'out_to_in'],
    [313, 'out_to_in'], [314, 'out_to_in']]);
  assert.deepEqual(shared, [[309, 'out_to_in', [15, 19]], [311, 'out_to_in', [15, 7, 19]],
    [312, 'in_to_out', [19, 21]]]);
});

test('pitch-third charts reconcile to the individual Spain rows, excluding No Movement', () => {
  // Independent column sums from all 126 Offers & Receptions rows, in types order.
  const controls = [
    [173, 92, 26, 7, 193], [116, 94, 9, 12, 184], [107, 85, 15, 12, 77], [120, 102, 9, 9, 107],
    [93, 92, 12, 8, 110], [125, 115, 17, 8, 152], [92, 125, 13, 14, 85], [132, 130, 19, 12, 177],
  ];
  for (const [i, { spain, leaders }] of reports.entries()) {
    for (const third of thirds) {
      assert.deepEqual(Object.keys(spain[third]).sort(), [...types].sort());
      for (const n of Object.values(spain[third])) assert.ok(Number.isSafeInteger(n) && n >= 0);
    }
    const totals = types.map(type => sum(thirds.map(third => spain[third][type])));
    assert.deepEqual(totals, controls[i]);
    assert.equal(sum(totals), spain.all);
    for (const [j, type] of types.entries()) {
      const { count, tiedWith } = leaders[type];
      assert.ok(count * (1 + tiedWith.length) <= totals[j]);
    }
  }
  const byThird = thirds.map(third => sum(reports.map(r => sum(Object.values(r.spain[third])))));
  assert.deepEqual(byThird, [1750, 1062, 268]);
});
