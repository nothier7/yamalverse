import assert from 'node:assert/strict';
import test from 'node:test';
import maps from './backfills/recipient-shot-maps.json' with { type: 'json' };
import recipients from './backfills/espn-shot-recipients.json' with { type: 'json' };
import clocks from './backfills/espn-event-clocks.json' with { type: 'json' };
import scores from './backfills/score-sequences.json' with { type: 'json' };
import lineups from './backfills/espn-lineups.json' with { type: 'json' };
import fixtures from './backfills/fotmob-shot-events.json' with { type: 'json' };
import supplements from './backfills/365scores-shot-gaps.json' with { type: 'json' };
import { identities } from '../src/app/lib/goalCombinationsEvidence.ts';
import { shotOrigin } from '../src/app/lib/supplementalShots.ts';

const gaps = new Map(supplements.reports.map(r => [r.id, r]));
const between = (n, min, max) => Number.isFinite(n) && n >= min && n <= max;

function credits(row) {
  const entries = [];
  for (const [, play, half, time, , , shooter, result, part, , , x, y] of row.shots ?? []) {
    entries.push(['play:' + play, { time, half, shooter, result, part, x, y }]);
  }
  for (const [seq, time, , shooter, result, part] of row.commentary ?? []) {
    entries.push(['commentary:' + seq, { time, shooter, result, part }]);
  }
  for (const [index, period, minute, name, result, part] of row.laliga ?? []) {
    const matches = Object.entries(lineups.players).filter(([, player]) => player === name);
    assert.equal(matches.length, 1);
    const half = period === 'FirstHalf' ? 1 : 2;
    entries.push(['laliga:' + index, { time: minute + "'", half, shooter: Number(matches[0][0]), result, part }]);
  }
  assert.equal(new Map(entries).size, entries.length);
  return new Map(entries);
}

test('recipient maps use the reviewed fixtures, player identities and exact final-pass credits', () => {
  const ids = fixtures.reports.map(r => r.id);
  assert.equal(ids.length, 208);
  for (const archive of [maps, recipients, lineups]) {
    assert.equal(archive.through, fixtures.through);
    assert.deepEqual(archive.reports.map(r => r.id), ids);
  }
  const teammates = new Set();
  const aliases = { 168531: 'Daniel Carvajal', 364815: 'Samuel Aghehowa', 157710: 'Nacho Fernández' };
  const normalize = name => name.normalize('NFD').replace(/\p{M}/gu, '');
  for (const group of [maps.players, maps.members]) {
    const seen = new Set();
    for (const { espn, names, name } of Object.values(group)) {
      assert.ok(espn !== recipients.playerId && !seen.has(espn));
      seen.add(espn);
      for (const spelling of names ?? [name]) {
        assert.equal(normalize(spelling), normalize(aliases[espn] ?? lineups.players[espn]));
      }
    }
  }
  for (const { fotmob, espn } of identities) assert.equal(maps.players[fotmob].espn, espn);

  const missing = [], linked = new Map(), clockDifferences = [];
  for (const [i, row] of maps.reports.entries()) {
    const report = fixtures.reports[i];
    const source = report.shots === null ? gaps.get(row.id) : report;
    assert.equal(row.url, source.url);
    assert.equal(Array.isArray(row.chart), report.shots === null);
    assert.equal(Array.isArray(row.shots), report.shots !== null);
    const pending = credits(recipients.reports[i]);
    for (const s of row.shots ?? row.chart) {
      const c = pending.get(s.link);
      assert.ok(c, 'Missing or duplicate credit #' + row.id + ' ' + s.link);
      pending.delete(s.link);
      teammates.add(c.shooter);
      if (row.chart) {
        assert.equal(maps.members[s.memberId].espn, c.shooter);
        assert.equal(s.time.replaceAll(' ', ''), c.time);
        assert.equal(s.result.toLowerCase(), c.result);
        assert.equal(s.bodyPart.toLowerCase(), c.part + ' foot');
      } else {
        const player = maps.players[s.playerId];
        assert.equal(player.espn, c.shooter);
        assert.ok(player.names.includes(s.playerName));
        assert.ok(s.minAdded === null || (Number.isSafeInteger(s.minAdded) && s.minAdded >= 0));
        const minute = s.min + "'" + (s.minAdded ? '+' + s.minAdded + "'" : '');
        if (minute !== c.time) clockDifferences.push([row.id, s.link, s.id, minute, c.time]);
        const period = { FirstHalf: 1, SecondHalf: 2 }[s.period];
        assert.ok(period && (!c.half || period === c.half));
        assert.equal(s.shotType, { left: 'LeftFoot', right: 'RightFoot', head: 'Header' }[c.part]);
        const result = s.isBlocked || s.isSavedOffLine ? 'blocked' : s.isOnTarget ? 'saved' :
          s.eventType === 'Post' ? 'woodwork' : 'missed';
        assert.equal(result, ['bar', 'left post', 'right post'].includes(c.result) ? 'woodwork' : c.result);
        linked.set(s.id, [row.id, s.link]);
      }
    }
    for (const link of pending.keys()) missing.push([row.id, link]);
  }
  assert.equal(teammates.size, 44);
  assert.deepEqual(missing, []);
  assert.deepEqual(clockDifferences, [[318, 'play:52019852', 2965652579, "48'", "49'"]]);
  assert.deepEqual(maps.unresolved.map(r => [r.id, r.link]), missing);
  for (const r of maps.unresolved) assert.ok(!linked.has(r.candidate));
  for (const r of maps.reviews) {
    assert.deepEqual(linked.get(r.event), [r.id, r.link]);
    for (const event of r.exclude ?? []) assert.ok(!linked.has(event));
  }
});

test('only the Gordon miss before Raphinha’s goal has a reviewed clock exception', () => {
  assert.equal(maps.clockReviews.length, 1);
  const [r] = maps.clockReviews;
  assert.deepEqual([r.id, r.link, r.candidate, r.minute, r.espnMinute, r.seconds],
    [318, 'play:52019852', 2965652579, 48, "49'", 2881]);
  const match = maps.reports.find(m => m.id === r.id);
  const ledger = recipients.reports.find(m => m.id === r.id);
  const fixture = scores.reports.find(m => m.id === r.id);
  assert.equal(r.fotmob, match.url);
  assert.equal(r.espn, fixture.url);
  const credit = ledger.shots.find(s => 'play:' + s[1] === r.link);
  assert.deepEqual(credit.slice(0, 9), [r.sequence, 52019852, 2, r.espnMinute, r.seconds, r.seconds, 268782, 'missed', 'right']);
  assert.deepEqual(credit.slice(11), [r.x, r.y]);
  assert.deepEqual([r.x, r.y, r.goalPositionY], [84.8, 54.5, 42.9]);
  const origin = shotOrigin(r.x, r.y);
  const crossing = shotOrigin(r.x, r.goalPositionY).y;
  const candidates = match.shots.filter(s => s.x === origin.x && s.y === origin.y &&
    Math.abs(s.goalCrossedY - crossing) < 1e-8);
  assert.equal(candidates.length, 1);
  const [shot] = candidates;
  assert.deepEqual([shot.link, shot.id, shot.playerId, shot.period, shot.min, shot.minAdded, shot.shotType, shot.eventType],
    [r.link, r.candidate, 906937, 'SecondHalf', r.minute, null, 'RightFoot', 'Miss']);
  assert.deepEqual([shot.expectedGoals, shot.expectedGoalsOnTarget], [0.06240382790565491, 0]);
  assert.ok(shot.goalCrossedY < 30.34);
  const next = clocks.reports.find(m => m.id === r.id).events.find(e => e[2] === r.sequence + 1);
  assert.deepEqual(next, [r.nextGoal.play, 2946, 47]);
  assert.deepEqual([fixture.goals[2].event, fixture.goals[2].minute], [r.nextGoal.play, r.nextGoal.minute]);
  assert.deepEqual([r.nextGoal.shot, r.nextGoal.minute], [2965653857, 50]);
  assert.deepEqual(r.otherShot, { id: 2965664471, minute: 58, eventType: 'AttemptSaved' });
});

test('non-goal shots stay separate from Yamal’s events and from other xG models', () => {
  const seen = new Set(fixtures.reports.flatMap(r => r.shots?.map(s => s.id) ?? []));
  const keys = new Set(supplements.reports.flatMap(r => r.shots.map(s => s.key)));
  const offLine = [];
  let missing = 0, zero = 0, saves = 0;
  for (const r of maps.reports) {
    for (const s of r.shots ?? []) {
      assert.ok(Number.isSafeInteger(s.id) && !seen.has(s.id));
      seen.add(s.id);
      assert.ok(between(s.x, 0, 105) && between(s.y, 0, 68));
      assert.ok(between(s.expectedGoals, 0, 1));
      assert.ok(['RegularPlay', 'FastBreak', 'SetPiece', 'FromCorner'].includes(s.situation));
      assert.ok([s.isOnTarget, s.isBlocked, s.isSavedOffLine].every(v => typeof v === 'boolean'));
      if (s.isOnTarget || s.isBlocked) assert.equal(s.eventType, 'AttemptSaved');
      else assert.ok(['Miss', 'Post'].includes(s.eventType));
      if (s.isOnTarget && !s.isBlocked) {
        assert.ok(between(s.goalCrossedY, 30.34, 37.66) && between(s.goalCrossedZ, 0, 2.44));
        assert.ok(between(s.expectedGoalsOnTarget, 0, 1));
        if (s.isSavedOffLine) offLine.push([r.id, s.id]);
        else saves++;
      } else assert.ok(!s.isSavedOffLine && [null, 0].includes(s.expectedGoalsOnTarget));
      if (s.expectedGoalsOnTarget === null) missing++;
      if (s.expectedGoalsOnTarget === 0) zero++;
    }
    for (const s of r.chart ?? []) {
      assert.ok(!keys.has(s.key) && s.key.endsWith(String(gaps.get(r.id).gameId)));
      keys.add(s.key);
      assert.ok(between(s.line, 0, 100) && between(s.side, 0, 100));
      assert.match(s.xg, /^0\.\d\d$/);
      assert.match(s.xgot, /^(?:-|0\.\d\d)$/);
      assert.equal('y' in s && 'z' in s, s.result === 'Saved');
    }
  }
  assert.equal(seen.size, 675 + 301);
  assert.equal(keys.size, 16 + 6);
  assert.deepEqual(offLine, [[261, 2854376449]]);
  assert.deepEqual({ missing, zero, saves }, { missing: 46, zero: 165, saves: 90 });
});

test('compare both ESPN position scales without assuming every play has a matching point', () => {
  const absent = [], outside = [], differences = [];
  let calibrated = 0, native = 0;
  for (const [i, r] of maps.reports.entries()) {
    const byLink = credits(recipients.reports[i]);
    for (const shot of r.shots ?? r.chart) {
      const { x, y } = byLink.get(shot.link);
      if (x === undefined) continue;
      if (x === 0 && y === 0) {
        absent.push(r.id);
        continue;
      }
      const [side, line] = x > 1 ? [x, y] : [100 - 50 * x, 100 - 100 * y];
      if (r.chart) {
        assert.ok(Math.abs(side - shot.side) < 1e-6 && Math.abs(line - shot.line) < 1e-6);
        native++;
      } else if (side < 69.5 || side > 98.9) {
        outside.push(r.id);
      } else {
        const origin = shotOrigin(side, line);
        if (Math.abs(shot.x - origin.x) < 1e-4 && Math.abs(shot.y - origin.y) < 1e-4) calibrated++;
        else differences.push(Number(shot.link.slice(5)));
      }
    }
  }
  assert.deepEqual({ calibrated, native }, { calibrated: 263, native: 5 });
  assert.deepEqual(absent, [138, 146, 160, 186, 197, 286]);
  assert.deepEqual(outside, [275, 331]);
  assert.deepEqual(differences, [
    46594179, 51544105, 51545583, 51780590, 52017674, 52024363, 52125718, 52128728,
    52654228, 52889637, 52891361, 52892095, 52894926, 53991329, 55129250,
  ]);
});
