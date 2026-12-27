import assert from 'node:assert/strict';
import test from 'node:test';
import archive from './backfills/espn-team-changes.json' with { type: 'json' };
import lineups from './backfills/espn-lineups.json' with { type: 'json' };
import sequences from './backfills/score-sequences.json' with { type: 'json' };
import stints from './backfills/espn-substitutions.json' with { type: 'json' };

const { reports, uefaReports, additionalPlayers } = archive;
const byId = new Map(reports.map(row => [row.id, row]));
const boundaries = [0, 45, 90, 105, 120];

function clock(period, minute, added) {
  assert.ok(Number.isInteger(period) && period >= 1 && period <= 4);
  assert.ok(Number.isInteger(minute) && minute >= boundaries[period - 1] && minute <= boundaries[period]);
  assert.ok(Number.isInteger(added) && added >= 0);
  if (added) assert.equal(minute, boundaries[period]);
  return [period, minute, added];
}

function compareClock(a, b) {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
}

test('timed changes match all ESPN fixtures, ordered pairs and Yamal substitution events', () => {
  assert.equal(archive.through, lineups.through);
  assert.equal(byId.size, 208);
  assert.deepEqual(reports.map(r => r.id), lineups.reports.map(r => r.id));
  const events = new Set(sequences.reports.flatMap(r => r.goals.map(goal => goal.event)));
  const scoreEvents = events.size;
  let addedTime = 0;
  for (const [index, { id, match, changes, red }] of reports.entries()) {
    const fixture = sequences.reports[index];
    const stint = stints.reports[index];
    assert.equal(fixture.id, id);
    assert.equal(String(match), new URL(fixture.url).searchParams.get('event'));
    assert.equal(match, lineups.reports[index].match);
    assert.equal(match, stint.match);
    assert.deepEqual(changes.map(([a, b]) => [a, b]), lineups.reports[index].changes);
    const yamal = changes.filter(([a, b]) => a === lineups.playerId || b === lineups.playerId);
    const change = stint.change;
    assert.deepEqual(yamal.map(c => c.slice(2)), change
      ? [[change.event, change.period, change.minute, change.added, change.goalsBefore]] : []);
    if (red) {
      assert.ok(Number.isSafeInteger(red.event) && red.event > 0 && !events.has(red.event));
      events.add(red.event);
    }
    for (const [, , event, , , added] of changes) {
      assert.ok(Number.isSafeInteger(event) && event > 0 && !events.has(event));
      events.add(event);
      if (added) addedTime++;
    }
  }
  assert.equal(events.size - scoreEvents, 981 + 20);
  assert.equal(addedTime, 36);
});

test('team events preserve period and scoring order; a bench red does not remove another player', () => {
  const bench = [];
  const sentOff = [];
  for (const [index, { id, changes, red }] of reports.entries()) {
    const active = new Set(lineups.reports[index].xi.map(([player]) => player));
    const events = changes.map(([incoming, outgoing, event, period, minute, added, goalsBefore]) =>
      ({ incoming, outgoing, event, period, minute, added, goalsBefore }));
    if (red) {
      assert.ok(Number.isInteger(red.changesBefore) && red.changesBefore >= 0 && red.changesBefore <= events.length);
      events.splice(red.changesBefore, 0, red);
    }
    let previous = [0, 0, 0];
    let goals = 0;
    const goalClocks = sequences.reports[index].goals.map(({ minute, added }) =>
      clock(boundaries.findIndex(end => end >= minute), minute, added));
    for (const event of events) {
      const current = clock(event.period, event.minute, event.added);
      assert.ok(compareClock(current, previous) >= 0, 'clock order #' + id);
      previous = current;
      assert.ok(Number.isInteger(event.goalsBefore) && event.goalsBefore >= goals);
      assert.ok(event.goalsBefore <= goalClocks.length);
      goals = event.goalsBefore;
      if (goals > 0) assert.ok(compareClock(goalClocks[goals - 1], current) <= 0);
      if (goals < goalClocks.length) assert.ok(compareClock(goalClocks[goals], current) >= 0);
      if (event === red) {
        assert.equal(active.delete(red.player), red.onPitch);
        if (red.onPitch) sentOff.push(id);
        else bench.push([id, red.player, red.minute]);
      } else {
        assert.ok(active.delete(event.outgoing) && !active.has(event.incoming));
        active.add(event.incoming);
      }
    }
    assert.equal(active.size, red?.onPitch ? 10 : 11);
  }
  assert.equal(sentOff.length, 19);
  assert.deepEqual(bench, [[338, 354334, 75]]);
  assert.deepEqual(byId.get(338).changes[1].slice(0, 5), [227765, 354334, 55540597, 2, 68]);
  assert.equal(byId.get(288).red.player, 128714);
  assert.equal(byId.get(288).red.minute, 85);
});

test('UEFA independently confirms the entrants and exits; preserve different pairings and clocks', () => {
  const players = { ...lineups.uefaPlayers, ...additionalPlayers };
  assert.equal(Object.keys(players).length, Object.keys(lineups.uefaPlayers).length + 19);
  assert.equal(new Set(Object.values(players).map(([id]) => id)).size, Object.keys(players).length);
  assert.deepEqual(uefaReports.map(r => r.id), lineups.uefaReports.map(r => r.id));
  assert.equal(uefaReports.length, 62);
  const events = new Set();
  const mismatchedPairs = [];
  let differentMinutes = 0;
  for (const { id, changes } of uefaReports) {
    const espn = byId.get(id).changes;
    assert.equal(changes.length, espn.length);
    for (const side of [0, 1]) {
      assert.deepEqual(new Set(changes.map(c => players[c[side]][0])), new Set(espn.map(c => c[side])));
    }
    for (const [incoming, outgoing, event, period, minute, added, offset] of changes) {
      assert.match(event, /^[a-f0-9-]{36}$/);
      assert.ok([0, 100].includes(offset));
      events.add(event);
      clock(period, minute, added);
      const [a, b, , p, m, extra] = espn.find(c => c[0] === players[incoming][0]);
      assert.equal(p, period);
      assert.ok(Math.abs(m + extra - minute - added) <= 1);
      if (minute !== m || added !== extra) differentMinutes++;
      if (b !== players[outgoing][0]) mismatchedPairs.push([id, minute, a, b, players[outgoing][0]]);
    }
  }
  assert.equal(events.size, 299);
  assert.equal(differentMinutes, 60);
  assert.deepEqual(mismatchedPairs, [[211, 58, 354334, 231050, 250465], [211, 58, 227765, 250465, 231050]]);
});
