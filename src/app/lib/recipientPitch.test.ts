import assert from 'node:assert/strict';
import test from 'node:test';
import maps from '../../../scripts/backfills/recipient-shot-maps.json' with { type: 'json' };
import ledger from '../../../scripts/backfills/score-sequences.json' with { type: 'json' };
import { pickRecipient, recipientPitch, recipientPosition, type PitchSelection } from './recipientPitch.ts';
import type { RecipientShot } from './recipientShots.ts';
import { shotOrigin } from './supplementalShots.ts';

test('all 208 fixtures stay in ledger order and all 307 linked non-goals fit the attacking half', () => {
  assert.equal(maps.reports.length, 208);
  assert.deepEqual(maps.reports.map(r => r.id), ledger.reports.map(r => r.id));
  const counts = { FotMob: 0, '365Scores': 0 };
  for (const report of maps.reports) {
    const shots = report.shots ?? report.chart;
    assert.ok(shots);
    for (const shot of shots) {
      const model = 'x' in shot ? 'FotMob' : '365Scores';
      const { x, y } = 'x' in shot ? shot : shotOrigin(shot.side, shot.line);
      const point = recipientPosition({ x, y, model });
      assert.ok(point && point.x >= 20 && point.x <= 700 && point.y >= 24 && point.y <= 549);
      counts[model]++;
    }
  }
  assert.deepEqual(counts, { FotMob: 301, '365Scores': 6 });
});

test('goalmouth, penalty spot and both sidelines use the shooter’s perspective; never clamp missing or outlying data', () => {
  const project = (x: number | null, y: number | null) => recipientPosition({ x, y, model: 'FotMob' });
  assert.deepEqual(project(105, 34), { x: 360, y: 24 });
  assert.deepEqual(project(94, 34), { x: 360, y: 134 });
  assert.deepEqual(project(52.5, 68), { x: 20, y: 549 });
  assert.deepEqual(project(52.5, 0), { x: 700, y: 549 });
  for (const x of [null, -1, 0, 52.49, 105.01, NaN, Infinity]) assert.equal(project(x, 34), null);
  for (const y of [null, -1, 68.01, NaN, Infinity]) assert.equal(project(94, y), null);
  assert.equal(recipientPosition({ x: 94, y: 34, model: null }), null);
});

test('preserve ledger order and individual credits when positions overlap or are unavailable', () => {
  const shot: RecipientShot = {
    key: 'first', match: 1, date: '2025-02-10', team: 'Barcelona', opponent: 'Betis', competition: 'La Liga',
    player: 1, name: 'A', slug: 'a', minute: '12′', outcome: 'saved', source: 'ESPN', sourceUrl: 'https://www.espn.com',
    model: 'FotMob', modelUrl: 'https://www.fotmob.com', x: 94, y: 34, xg: 0.12,
  };
  const { marks, missing } = recipientPitch([
    shot, { ...shot, key: 'outside', x: 52 }, { ...shot, key: 'second', outcome: 'goals', xg: null },
    { ...shot, key: 'unresolved', model: null, modelUrl: null, x: null, y: null, xg: null },
  ]);
  assert.deepEqual(marks.map(m => m.key), ['first', 'second']);
  assert.deepEqual(missing.map(s => s.key), ['outside', 'unresolved']);
  assert.deepEqual(recipientPitch([]), { marks: [], missing: [] });
});

test('mobile and desktop taps pick a goal on exact ties, cycle close shots and recover a stale selection', () => {
  const marks: Parameters<typeof pickRecipient>[0] = [
    { key: 'a', outcome: 'blocked', x: 360, y: 134 },
    { key: 'b', outcome: 'goals', x: 360, y: 134 },
    { key: 'c', outcome: 'saved', x: 363, y: 136 },
  ];
  for (const width of [256, 320, 375, 720]) {
    const tap = { width, x: width / 2, y: 134 * width / 720 };
    let current: PitchSelection | undefined = { kind: 'tap', nearest: 'b', key: 'removed' };
    for (const key of ['b', 'a', 'c', 'b']) {
      current = pickRecipient(marks, tap, current);
      assert.equal(current?.key, key);
    }
    assert.equal(pickRecipient(marks, { ...tap, x: tap.x - 22 })?.key, 'b');
    assert.equal(pickRecipient(marks, { ...tap, x: tap.x - 23 }), undefined);
    assert.equal(pickRecipient(marks, { ...tap, width: 0 }, current), current);
    assert.equal(pickRecipient([], tap, current), current);
  }
});
