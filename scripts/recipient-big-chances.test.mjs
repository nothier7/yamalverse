import assert from 'node:assert/strict';
import test from 'node:test';
import ledger from './backfills/recipient-big-chances.json' with { type: 'json' };
import archive from './backfills/fotmob-shot-events.json' with { type: 'json' };
import raw from './backfills/espn-shot-recipients.json' with { type: 'json' };
import { classify, targets } from './collect-recipient-big-chances.mjs';

const byId = new Map(ledger.reports.map(row => [row.id, row]));
const known = row => row.shots.filter(s => s.bigChance === true);
const goals = shots => shots.filter(s => s.link.startsWith('goal:'));
const nong = shots => shots.filter(s => !s.link.startsWith('goal:'));
const count = n => Number.isSafeInteger(n) && n >= 0;

test('creator, finisher and team data reconcile with all reviewed fixture and event IDs', () => {
  assert.equal(ledger.through, archive.through);
  assert.equal(byId.size, 208);
  assert.deepEqual([...byId.keys()], archive.reports.map(r => r.id));
  const seen = new Set();
  for (const fixture of archive.reports) {
    const row = byId.get(fixture.id);
    const shots = targets.get(fixture.id);
    const covered = shots.length > 0 && fixture.shots !== null;
    assert.equal(row.url, covered ? fixture.url : null);
    assert.equal(row.source, covered ? 'FotMob' : null);
    assert.equal(new Set(row.shots.map(s => s.link)).size, shots.length);
    if (!covered) {
      assert.deepEqual(row.players, []);
      for (const field of ['creator', 'chances', 'assists', 'teamBig', 'teamMissed']) assert.equal(row[field], null);
      assert.ok(row.shots.every(s => s.bigChance === null && !s.url));
      continue;
    }
    assert.equal(row.chances, fixture.chances_created);
    assert.equal(row.assists, goals(row.shots).length);
    assert.ok(count(row.teamBig) && count(row.teamMissed) && row.teamMissed <= row.teamBig);
    assert.ok(row.creator === null || (count(row.creator) && row.creator <= Math.min(row.chances, row.teamBig)));
    assert.deepEqual(row.players.map(p => p.playerId), [...new Set(shots.map(s => s.playerId))]);
    for (const p of row.players) {
      assert.equal(p.shots, p.ids.length);
      assert.equal(p.goals, p.goalsIds.length);
      for (const id of p.ids) {
        assert.ok(Number.isSafeInteger(id) && !seen.has(id));
        seen.add(id);
      }
      assert.ok(p.goalsIds.every(id => p.ids.includes(id)));
      assert.equal(new Set(p.goalsIds).size, p.goals);
      assert.ok(p.missed === null || (count(p.missed) && p.missed <= p.shots - p.goals));
      const positives = nong(known(row)).filter(s => s.player === p.playerId);
      if (positives.length) assert.ok(p.missed >= positives.length);
    }
    assert.ok(known(row).length <= (row.creator ?? 0));
    assert.ok(nong(known(row)).length <= row.teamMissed);
    assert.ok(goals(known(row)).length <= row.teamBig - row.teamMissed);
    if (known(row).length) {
      assert.ok(!raw.gaps.some(g => g.id === row.id));
      assert.equal(row.shots.length, row.chances);
    }
  }
});

test('forward and reversed lookups regenerate identical classifications without inferring unknowns', () => {
  for (const rows of [ledger.reports, ledger.reports.toReversed()]) {
    for (const row of rows) {
      assert.deepEqual(classify(row.id, row.source ? row : null), row.shots, 'fixture #' + row.id);
    }
  }
  const all = ledger.reports.flatMap(r => r.shots);
  assert.equal(all.length, 380);
  assert.equal(ledger.reports.filter(r => r.source).length, 157);
  assert.equal(all.filter(s => typeof s.event === 'string').length, 9);
  assert.deepEqual([true, false, null].map(v => {
    const shots = all.filter(s => s.bigChance === v);
    return [shots.length, goals(shots).length];
  }), [[43,14], [18,2], [319,57]]);
  assert.deepEqual(Object.fromEntries(Object.entries(Object.groupBy(all, s => s.basis)).map(([k,v]) => [k,v.length])), {
    'creator-all': 43, 'no-big-misses': 16, 'no-big-goals': 2, null: 319,
  });
  assert.equal(ledger.reports.filter(r => nong(known(r)).length).length, 22);
});

test('a nearby miss, aggregate discrepancy or missing creator or recipient field cannot force a positive', () => {
  const row = byId.get(129);
  assert.equal(row.shots[0].basis, 'creator-all');
  for (const patch of [{ creator: null }, { chances: 2 }, { players: [{ ...row.players[0], missed: null }] }]) {
    assert.equal(classify(row.id, { ...row, ...patch })[0].bigChance, null);
  }
  const repeated = byId.get(325);
  assert.deepEqual(repeated.shots.filter(s => s.player === 906937).map(s => [s.link, s.bigChance]),
    [['play:52654228', null]]);
  const disputed = byId.get(317);
  assert.deepEqual([disputed.creator, known(disputed).length], [2, 0]);
  // A big miss can happen without a shot (#332). Neither a player whose
  // totals happen to match nor the remaining teammates get forced flags.
  assert.deepEqual(byId.get(209).shots.map(s => s.bigChance), [null, null, null]);
  assert.equal(byId.get(318).shots.find(s => s.link === 'play:52019852').bigChance, null);
  assert.ok(byId.get(332).chances > byId.get(332).shots.length);
  assert.equal(known(byId.get(332)).length, 0);
  for (const id of [233,257,338]) assert.equal(byId.get(id).creator, null);
});
