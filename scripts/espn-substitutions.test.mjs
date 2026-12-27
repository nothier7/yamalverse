import assert from 'node:assert/strict';
import test from 'node:test';
import stints from './backfills/espn-substitutions.json' with { type: 'json' };
import archive from './backfills/score-sequences.json' with { type: 'json' };
import old from './backfills/team-sheets-2023-26.json' with { type: 'json' };
import recent from './backfills/team-sheets-2026-autumn.json' with { type: 'json' };

const rows = stints.reports;
const teams = [...old, ...recent].filter(s => s.id !== null && s.date <= stints.through);
const fixtures = new Map(archive.reports.map(s => [s.id, s]));

test('ESPN changes agree with the starting XI and scoring ledger for all reviewed appearances', () => {
  assert.equal(stints.playerId, archive.playerId);
  assert.equal(rows.length, 208);
  assert.deepEqual(rows.map(r => r.id), teams.map(t => t.id));
  const events = new Set(archive.reports.flatMap(s => s.goals.map(e => e.event)));
  for (const [i, { id, date, match, change }] of rows.entries()) {
    const sheet = teams[i], fixture = fixtures.get(id);
    assert.equal(date, sheet.date);
    assert.equal(date, fixture.date);
    assert.equal(sheet.url, fixture.url);
    assert.equal(String(match), new URL(sheet.url).searchParams.get('event'));
    assert.equal(sheet.selection, change?.action === 'on' ? 'substitute' : 'starting');
    if (!change) continue;
    assert.ok(['on', 'off'].includes(change.action));
    assert.ok(Number.isSafeInteger(change.event) && !events.has(change.event));
    events.add(change.event);
    assert.ok(Number.isSafeInteger(change.partner) && change.partner > 0 && change.partner !== stints.playerId);
    assert.ok([1, 2, 3, 4].includes(change.period));
    assert.ok(Number.isInteger(change.minute) && change.minute >= [0, 0, 45, 90, 105][change.period]);
    assert.ok(change.minute <= [0, 45, 90, 105, 120][change.period]);
    assert.ok(Number.isInteger(change.added) && change.added >= 0);
    assert.ok(Number.isInteger(change.goalsBefore) && change.goalsBefore >= 0 && change.goalsBefore <= fixture.goals.length);
  }
  assert.equal(rows.filter(r => r.change?.action === 'on').length, 33);
  assert.equal(rows.filter(r => r.change?.action === 'off').length, 82);
  assert.equal(rows.filter(r => r.change === null).length, 93);
});

test('all contributions occur on the pitch; the boundary is an event index, not a minute estimate', () => {
  let scored = 0, conceded = 0, goals = 0, assists = 0, offPitch = 0;
  for (const { id, change } of rows) {
    const sequence = fixtures.get(id).goals;
    for (const [index, event] of sequence.entries()) {
      const playing = !change || (change.action === 'on' ? index >= change.goalsBefore : index < change.goalsBefore);
      if (!playing) {
        assert.equal(event.role, null, 'off-pitch contribution in ' + id);
        offPitch++;
        continue;
      }
      if (event.side === 'for') scored++;
      else conceded++;
      if (event.role === 'goal') goals++;
      if (event.role === 'assist') assists++;
    }
  }
  assert.deepEqual({ scored, conceded, goals, assists, offPitch },
    { scored: 468, conceded: 196, goals: 75, assists: 73, offPitch: 128 });
});

test('interval changes, added time and same-minute substitutions preserve the published order', () => {
  const boundary = id => {
    const { change } = rows.find(r => r.id === id);
    return [change.action, change.period, change.minute, change.added, change.goalsBefore];
  };
  assert.deepEqual(boundary(161), ['off', 4, 105, 0, 5]); // after the 105+2 goal
  assert.deepEqual(boundary(168), ['on', 1, 45, 0, 0]);
  assert.deepEqual(boundary(226), ['off', 2, 89, 0, 4]); // before the 89th-minute goal
  assert.deepEqual(boundary(306), ['off', 1, 45, 9, 1]);
});
