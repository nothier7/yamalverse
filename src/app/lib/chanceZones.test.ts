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
  assert.deepEqual([origins, receipts], [73, 73]);
  assert.deepEqual(delivery.map(g => g.events.length), [5, 6, 62]);
  assert.deepEqual(reception.map(g => g.events.length), [24, 27, 22]);
  const from = new Set(delivery.flatMap(g => g.events.map(e => e.key)));
  const to = new Set(reception.flatMap(g => g.events.map(e => e.key)));
  assert.equal([...from].filter(key => to.has(key)).length, 73);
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

test('reported lanes follow the particular delivery and reception, not the starting wing or the shot', () => {
  const expected = [
    ['154:goal:42070889', 'middle', 'middle'],
    ['160:goal:42257507', 'right', 'middle'],
    ['166:goal:42454093', 'right', 'middle'],
    ['173:goal:42751066', 'right', 'right'],
    ['180:goal:43066176', 'right', 'right'],
    ['185:goal:43279977', 'right', 'left'],
    ['185:goal:43280373', 'right', 'right'],
    ['195:goal:43639712', 'right', 'right'],
    ['196:goal:43656143', 'right', 'middle'],
    ['196:goal:43657927', 'middle', 'middle'],
    ['207:goal:44026234', 'right', 'middle'],
    ['208:goal:44044435', 'right', 'left'],
    ['210:goal:44133135', 'right', 'right'],
    ['214:goal:44356448', 'right', 'middle'],
    ['215:goal:44390604', 'right', 'right'],
    ['219:goal:44517690', 'right', 'right'],
    ['222:goal:44581075', 'right', 'middle'],
    ['228:goal:44749759', 'right', 'middle'],
    ['238:goal:44977791', 'right', 'right'],
    ['245:goal:45148244', 'right', 'middle'],
    ['245:goal:45149427', 'right', 'right'],
    ['250:goal:45267551', 'right', 'middle'],
    ['258:goal:45826185', 'right', 'middle'],
    ['259:goal:45843401', 'middle', 'right'],
    ['259:goal:45843458', 'right', 'middle'],
    ['260:goal:46012990', 'right', 'left'],
    ['262:goal:46163289', 'right', 'middle'],
    ['263:goal:46199095', 'right', 'right'],
    ['268:goal:46436843', 'right', 'left'],
    ['268:goal:46439131', 'middle', 'middle'],
    ['270:goal:46490461', 'right', 'middle'],
    ['274:goal:46569811', 'left', 'right'],
    ['276:goal:46612861', 'middle', 'left'],
    ['284:goal:46859720', 'right', 'middle'],
    ['290:goal:47054141', 'right', 'right'],
    ['297:goal:47246186', 'left', 'middle'],
    ['304:goal:47426039', 'right', 'left'],
    ['304:goal:47426184', 'right', 'right'],
    ['319:goal:52125195', 'right', 'middle'],
    ['325:goal:52649813', 'right', 'right'],
    ['325:goal:52652823', 'right', 'middle'],
    ['327:goal:53022403', 'left', 'middle'],
    ['331:goal:53604846', 'right', 'middle'],
    ['332:goal:53812247', 'right', 'middle'],
    ['335:goal:54593225', 'right', 'right'],
    ['337:goal:55129628', 'right', 'right'],
    ['338:goal:55539809', 'right', 'middle'],
  ] as const;
  for (const [key, origin, receipt] of expected) {
    const { delivery, reception } = chanceZones(shots.filter(s => s.key === key));
    assert.equal(delivery.find(group => group.events.length)?.lane ?? null, origin, key);
    assert.equal(reception.find(group => group.events.length)?.lane ?? null, receipt, key);
  }
  // Distinct Opta sequences for 2–0 and 5–0, no transfer between the two assists.
  assert.notEqual(laneReports.get('196:goal:43656143')?.from?.url, laneReports.get('196:goal:43657927')?.to?.url);
  assert.equal(laneReports.has('219:goal:44518117'), false); // Koundé's later goal was overturned.
  assert.notDeepEqual(laneReports.get('268:goal:46436843'), laneReports.get('268:goal:46439131'));
  // Document the locations, not a deliberate pass through the keeper.
  assert.match(laneReports.get('263:goal:46199095')?.from?.url ?? '', /J6Nls0T_spE&t=12s/);
});

test('two assists to the same recipient can come from opposite flanks without sharing first-touch evidence', () => {
  const pair = shots.filter(s => s.match === 321 && s.outcome === 'goals' && s.slug === 'raphinha');
  assert.equal(pair.length, 2);
  const { delivery, reception } = chanceZones(pair);
  assert.deepEqual(delivery.map(group => group.events.map(e => e.key)), [
    ['321:goal:55885527'], [], ['321:goal:55882439'],
  ]);
  assert.deepEqual(reception.map(group => group.events.map(e => e.key)), [
    ['321:goal:55882439'], ['321:goal:55885527'], [],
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
