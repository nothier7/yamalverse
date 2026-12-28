import assert from 'node:assert/strict';
import test from 'node:test';
import clocks from './backfills/espn-event-clocks.json' with { type: 'json' };
import stints from './backfills/espn-team-changes.json' with { type: 'json' };
import scores from './backfills/score-sequences.json' with { type: 'json' };
import duration from './backfills/impact-duration.json' with { type: 'json' };

const boundaries = [45, 90, 105, 120];
const extra = [161, 190, 235, 245, 248, 254, 314];

test('each event clock joins the same fixture, preserves the scoring split and excludes shootouts', () => {
  assert.equal(clocks.through, scores.through);
  assert.equal(clocks.reports.length, 208);
  const seen = new Set();
  const reversals = new Set();
  const tied = [];
  let comments = 0;
  for (const [i, { id, match, events }] of clocks.reports.entries()) {
    const { changes, red } = stints.reports[i];
    const { goals, url } = scores.reports[i];
    assert.equal(stints.reports[i].id, id);
    assert.equal(scores.reports[i].id, id);
    assert.equal(match, stints.reports[i].match);
    assert.equal(String(match), new URL(url).searchParams.get('event'));
    const timeline = changes.map(([, , event, , minute, added, goalsBefore]) =>
      ({ event, minute, added, goalsBefore, action: 'change' }));
    if (red) timeline.splice(red.changesBefore, 0, { ...red, action: 'red' });
    let index = 0, prefix = 0;
    let previous;
    for (const [event, seconds, comment] of events) {
      assert.ok(!seen.has(event));
      seen.add(event);
      const action = timeline[index]?.event === event ? timeline[index++] : null;
      if (action) assert.equal(action.goalsBefore, prefix);
      const item = action ?? goals[prefix++];
      assert.equal(item.event, event);
      assert.ok(Number.isInteger(seconds) && seconds >= (previous?.seconds ?? 0));
      assert.equal(Math.ceil(seconds / 60), item.minute, 'provider clock #' + id);
      if (item.added) assert.equal(seconds, item.minute * 60);
      if (comment !== null) {
        assert.ok(Number.isSafeInteger(comment) && comment > 0);
        comments++;
        if (previous?.comment && previous.comment > comment) {
          // ESPN can publish half-time changes in either order, but this
          // must not change which goals belong to a player's shift.
          assert.equal(seconds, 2700);
          assert.equal(previous.seconds, seconds);
          assert.equal(action?.action, 'change');
          assert.equal(previous.kind, 'change');
          reversals.add(id);
        }
      }
      const kind = action?.action ?? 'goal';
      if (previous && previous.minute === item.minute && previous.added === item.added &&
          (kind === 'goal') !== (previous.kind === 'goal')) {
        assert.ok(previous.seconds < seconds);
        tied.push([id, previous.kind, previous.seconds, seconds]);
      }
      previous = { seconds, kind, comment, minute: item.minute, added: item.added };
    }
    assert.equal(index, timeline.length);
    assert.equal(prefix, goals.length);
  }
  assert.equal(seen.size, 981 + 20 + 792);
  assert.equal(comments, 1738);
  assert.deepEqual([...reversals], [134, 137, 148, 162, 185, 251, 256, 270, 300, 301]);
  assert.deepEqual(tied, [
    // A substitution at 2700 is an interval change, after any first-half goal.
    [153, 'change', 4746, 4799], [166, 'goal', 2654, 2700], [172, 'goal', 3613, 3650],
    [177, 'goal', 3617, 3652], [203, 'change', 5064, 5086], [226, 'change', 5298, 5321],
    [303, 'goal', 2662, 2700], [332, 'change', 3680, 3718], [337, 'goal', 2659, 2700],
    [320, 'goal', 2667, 2700],
  ]);
});

test('period ends retain both provider clocks, extras and explicit missing Supercopa readings', () => {
  const seen = new Set();
  const gaps = [], conflicts = [];
  for (const [i, { id, match, ends }] of clocks.reports.entries()) {
    const fixture = duration.reports[i];
    assert.equal(fixture.id, id);
    assert.equal(fixture.match, match);
    if (ends === null) {
      assert.equal(fixture.clock, null);
      assert.equal(fixture.finish, 'FULL_TIME');
      gaps.push(id);
      continue;
    }
    assert.equal(ends.length, extra.includes(id) ? 4 : 2);
    let last = 0;
    for (const [p, [event, added, sequence, seconds, displayed]] of ends.entries()) {
      assert.ok(Number.isSafeInteger(event) && event > 0 && !seen.has(event));
      seen.add(event);
      assert.ok(Number.isInteger(sequence) && sequence > last);
      last = sequence;
      assert.ok([added, displayed].every(n => Number.isInteger(n) && n >= 0));
      const end = boundaries[p] * 60;
      assert.ok(Number.isInteger(seconds) && (seconds === end ||
        (seconds >= end + (displayed - 1) * 60 && seconds <= end + displayed * 60)));
      if (added !== displayed) {
        assert.equal(Math.abs(added - displayed), 1);
        conflicts.push(id);
      }
    }
    const added = ends.at(-1)[4];
    assert.equal(fixture.clock, boundaries[ends.length - 1] + "'" + (added ? '+' + added + "'" : ''));
  }
  assert.equal(seen.size, 422);
  assert.deepEqual(conflicts, [140, 141, 155, 167, 169, 174, 183, 233, 323]);
  assert.deepEqual(gaps, duration.regulationChecks.map(c => c.id));
  assert.deepEqual(clocks.supercups.map(c => c.id), gaps);
  assert.deepEqual(clocks.supercups.map(c => c.announced), [[1, 7], [9, 8], [2, 0], [3, 5]]);
});

test('UEFA phase boundaries exclude penalties; seconds align with the existing UEFA changes', () => {
  const seen = new Set();
  let changes = 0;
  assert.equal(clocks.uefaReports.length, 62);
  for (const [i, { id, ends, seconds }] of clocks.uefaReports.entries()) {
    const fixture = stints.uefaReports[i];
    assert.equal(fixture.id, id);
    assert.equal(ends.length, extra.includes(id) ? 4 : 2);
    for (const [p, [event, minute, added, second, offset]] of ends.entries()) {
      assert.match(event, /^[0-9a-f-]{36}$/);
      assert.ok(!seen.has(event));
      seen.add(event);
      assert.equal(minute, boundaries[p]);
      assert.ok(Number.isInteger(added) && added >= 0);
      assert.ok(Number.isInteger(second) && second >= 0 && second < 60);
      assert.ok(offset >= 0 && offset % 100 === 0);
    }
    assert.equal(seconds.length, fixture.changes.length);
    for (const s of seconds) assert.ok(Number.isInteger(s) && s >= 0 && s < 60);
    changes += seconds.length;
  }
  assert.equal(seen.size, 132);
  assert.equal(changes, 299);
});
