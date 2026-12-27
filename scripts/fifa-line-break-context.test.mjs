import assert from 'node:assert/strict';
import test from 'node:test';
import { worldCupMoments } from '../src/app/competitions/worldCupMoments.ts';
import context from './backfills/fifa-line-break-context.json' with { type: 'json' };
import partners from './backfills/fifa-pass-partners.json' with { type: 'json' };
import progression from './backfills/fifa-progression.json' with { type: 'json' };

// Spain's Line Breaks team diagram: total attempts and defensive-line attempts
// vs 4, 3, 2 units. Final column: Completed Line Breaks on Key Statistics p. 3.
const controls = [
  [174, 1, 11, 22, 144], [190, 2, 10, 15, 159], [164, 1, 6, 10, 134], [170, 6, 12, 7, 142],
  [178, 1, 13, 10, 143], [194, 1, 12, 16, 159], [138, 2, 10, 7, 98], [226, 1, 14, 16, 182],
];

function verify(row, index) {
  const { id, date, opponent } = worldCupMoments[index];
  const { line_breaks: breaks, source } = progression[index];
  const network = partners.reports[index];
  assert.deepEqual([row.id, row.date, row.opponent], [id, date, opponent]);
  assert.equal(row.id, progression[index].id);
  assert.equal(row.id, network.id);
  assert.equal(row.source, source);
  assert.equal(row.page, breaks.page);
  assert.equal(row.teamPage, breaks.page - 2, 'Spain team diagram');

  const shirts = Object.keys(network.sent);
  const player = {
    completed: breaks.completed,
    pass: breaks.distribution.pass,
    cross: breaks.distribution.cross,
    ballProgression: breaks.distribution.ball_progression,
    defensiveLine: breaks.four_units.defensive + breaks.three_units.defensive + breaks.two_units.defensive,
  };
  for (const [key, count] of Object.entries(player)) {
    const { spain, rank, tiedWith, teammates } = row[key];
    assert.deepEqual(Object.keys(teammates), shirts, 'Missing or extra shirt');
    const values = Object.values(teammates);
    assert.ok(values.every(n => Number.isSafeInteger(n) && n >= 0), 'Invalid count');
    assert.equal(spain, values.reduce((a, b) => a + b, count), key);
    assert.equal(rank, 1 + values.filter(n => n > count).length, 'Rank');
    assert.deepEqual(tiedWith, shirts.filter(s => teammates[s] === count).map(Number), 'Ties');
  }
  for (const shirt of shirts) {
    const attempts = row.pass.teammates[shirt] + row.cross.teammates[shirt] + row.ballProgression.teammates[shirt];
    assert.ok(row.completed.teammates[shirt] <= attempts && row.defensiveLine.teammates[shirt] <= attempts);
  }
  const [total, four, three, two, completed] = controls[index];
  assert.equal(row.pass.spain + row.cross.spain + row.ballProgression.spain, total);
  assert.equal(row.defensiveLine.spain, four + three + two, 'Defensive line attempts');
  assert.equal(row.completed.spain, completed);
}

test('Spain line-break totals, ranks and ties reconcile with all eight FIFA reports', () => {
  assert.equal(context.reports.length, controls.length);
  context.reports.forEach(verify);
  const leaders = context.reports.filter(row => row.ballProgression.rank === 1);
  assert.deepEqual(leaders.map(row => row.id), [307, 310, 311, 312, 313, 314]);
  assert.deepEqual(leaders.filter(row => !row.ballProgression.tiedWith.length).map(row => row.id), [310, 313, 314]);
});

test('reject omitted zeros, lost ties, incorrect ranks and the opponent diagram', () => {
  const row = structuredClone(context.reports[0]);
  delete row.cross.teammates[5];
  assert.throws(() => verify(row, 0), /Missing or extra shirt/);
  const first = context.reports[0];
  assert.throws(() => verify({ ...first, cross: { ...first.cross, tiedWith: [] } }, 0), /Ties/);
  assert.throws(() => verify({ ...first, pass: { ...first.pass, rank: 10 } }, 0), /Rank/);
  assert.throws(() => verify({ ...first, teamPage: 9 }, 0), /Spain team diagram/);
});
