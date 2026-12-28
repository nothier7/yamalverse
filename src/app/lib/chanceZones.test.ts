import assert from 'node:assert/strict';
import test from 'node:test';
import ledger from '../../../scripts/backfills/score-sequences.json' with { type: 'json' };
import { buildChanceCreationReport } from './chanceCreation.ts';
import { laneReports } from './chanceZoneEvidence.ts';
import { chanceZones } from './chanceZones.ts';

const fixtures = ledger.reports.map(r => {
  const start = Number(r.date.slice(0, 4)) - Number(r.date.slice(5, 7) < '08');
  return {
    id: r.id, team: r.team, date: r.date, competition: r.competition, opponent: r.opponent, result_score: r.score,
    goals: r.goals.filter(g => g.role === 'goal').length, assists: r.goals.filter(g => g.role === 'assist').length,
    season: start + '/' + String(start + 1).slice(2),
  };
});

const all = buildChanceCreationReport(fixtures, { view: 'zones' });
const shots = all.shots;

test('every verified shot belongs to exactly one heatmap cell, facing goal, independent of fixture order', () => {
  const zones = chanceZones(shots);
  assert.deepEqual(zones, all.zones);
  assert.deepEqual(zones, chanceZones(shots.toReversed()));
  assert.deepEqual(zones, buildChanceCreationReport(fixtures.toReversed(), { view: 'zones' }).zones);
  assert.deepEqual([zones.mapped, zones.goals, zones.matches, zones.approximate], [380, 73, 161, 9]);
  assert.deepEqual(zones.cells.map(c => c.keys.length), [
    0, 14, 97, 34, 0, 0, 23, 82, 56, 0, 0, 11, 37, 18, 0, 0, 2, 5, 1, 0,
  ]);
  assert.deepEqual(zones.cells.flatMap(c => c.keys).sort(), shots.map(s => s.key).sort());
  for (const shot of shots) {
    const i = zones.cells.findIndex(cell => cell.keys.includes(shot.key));
    assert.ok(shot.x !== null && shot.y !== null && shot.modelUrl);
    assert.ok((68 - shot.y) >= i % 5 * 13.6 && (68 - shot.y) <= (i % 5 + 1) * 13.6);
    assert.ok((105 - shot.x) >= Math.floor(i / 5) * 8.75 && (105 - shot.x) <= (Math.floor(i / 5) + 1) * 8.75);
  }
  assert.equal(zones.cells.reduce((sum, c) => sum + c.goals, 0), zones.goals);
});

test('documented delivery and first contact are independent, cited and limited to credited assists', () => {
  const { delivery, reception, origins, receipts } = chanceZones(shots);
  assert.deepEqual([origins, receipts], [43, 31]);
  assert.deepEqual(delivery.map(g => g.events.length), [3, 1, 39]);
  assert.deepEqual(reception.map(g => g.events.length), [20, 5, 6]);
  const from = new Set(delivery.flatMap(g => g.events.map(e => e.key)));
  const to = new Set(reception.flatMap(g => g.events.map(e => e.key)));
  assert.equal([...from].filter(key => to.has(key)).length, 27);
  assert.deepEqual(new Set([...from, ...to]), new Set(laneReports.keys()));
  for (const group of [...delivery, ...reception]) {
    for (const event of group.events) {
      assert.equal(shots.find(s => s.key === event.key)?.outcome, 'goals');
      assert.ok(event.source);
      assert.equal(new URL(event.url).protocol, 'https:');
    }
  }
  const shot = shots.find(s => s.key === '192:goal:43404208');
  assert.ok(shot);
  const noPoint = chanceZones([{ ...shot, model: null, modelUrl: null, x: null, y: null }]);
  assert.deepEqual([noPoint.mapped, noPoint.origins, noPoint.receipts], [0, 1, 1]);
  assert.equal(noPoint.delivery[2].events[0].key, shot.key);
  assert.equal(noPoint.reception[0].events[0].key, shot.key);
  for (const edit of [{ player: -1 }, { minute: '48′' }, { date: '1900-01-01' }, { team: 'Barcelona' },
    { match: -1 }, { opponent: 'France' }, { outcome: 'saved' } as const]) {
    const mismatch = chanceZones([{ ...shot, ...edit }]);
    assert.equal(mismatch.origins + mismatch.receipts, 0);
  }
  assert.deepEqual(chanceZones([shot, shot]), chanceZones([]));
});

test('two assists to the same recipient can come from opposite flanks without sharing first-touch evidence', () => {
  const pair = shots.filter(s => s.match === 321 && s.outcome === 'goals' && s.slug === 'raphinha');
  assert.equal(pair.length, 2);
  const { delivery, reception } = chanceZones(pair);
  assert.deepEqual(delivery.map(group => group.events.map(e => e.key)), [
    ['321:goal:55885527'], [], ['321:goal:55882439'],
  ]);
  assert.deepEqual(reception.map(group => group.events.map(e => e.key)), [
    ['321:goal:55882439'], [], [],
  ]);
});

test('boundaries are closed at touchlines, and missing or unverified positions do not become zeroes', () => {
  const shot = shots[0];
  for (const [x, y, index] of [[105, 68, 0], [105, 0, 4], [52.5, 68, 25], [52.5, 0, 29],
    [96.2501, 34, 2], [96.25, 34, 7], [70, 34, 22]]) {
    const zone = chanceZones([{ ...shot, x, y }]);
    assert.deepEqual(zone.cells[index].keys, [shot.key]);
    assert.equal(zone.mapped, 1);
  }
  for (const edit of [{ x: 52.49 }, { x: 105.1 }, { y: -1 }, { y: 68.1 }, { x: NaN }, { y: Infinity },
    { y: null }, { x: null }, { model: null }, { modelUrl: null }]) {
    assert.equal(chanceZones([{ ...shot, ...edit }]).mapped, 0);
  }
});

test('player and team filters scope every layer; zones are not populated for other views or invalid filters', () => {
  const scoped = buildChanceCreationReport(fixtures, { view: 'zones', team: 'spain', player: 'nico-williams' });
  assert.ok(scoped.zones?.mapped && scoped.zones.receipts);
  assert.deepEqual(scoped.zones, chanceZones(shots.filter(s => s.team === 'Spain' && s.slug === 'nico-williams')));
  assert.equal(buildChanceCreationReport(fixtures, { view: 'zones', player: 'nobody' }).zones, null);
  assert.equal(buildChanceCreationReport(fixtures, { view: 'map' }).zones, null);
});
