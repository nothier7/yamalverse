import assert from 'node:assert/strict';
import test from 'node:test';
import { worldCupMoments } from '../src/app/competitions/worldCupMoments.ts';
import progression from './backfills/fifa-progression.json' with { type: 'json' };

// Spain #19. Controls from the separate In Possession summary (pp. 42–44)
// and Offering to Receive table (p. 21, or p. 20 in the Belgium ALT report).
// Columns: line breaks attempted/completed, offers made/received.
const controls = [
  [7, 4, 13, 9], [11, 5, 30, 14], [4, 2, 31, 15], [6, 5, 48, 18],
  [12, 9, 36, 13], [18, 13, 60, 26], [7, 5, 48, 19], [9, 6, 51, 25],
];

function sum(group, keys) {
  const counts = keys.map(key => group[key]);
  assert.ok(counts.every(n => Number.isSafeInteger(n) && n >= 0), 'Missing or invalid count');
  return counts.reduce((total, count) => total + count, 0);
}

function verify(row, index) {
  const { id, fifa } = worldCupMoments[index];
  const { line_breaks: breaks, offers } = row;
  assert.equal(row.id, id);
  assert.equal(row.document, fifa.document);
  assert.equal(row.source, 'https://www.fifatrainingcentre.com/media/native/tournaments/fifa-world-cup/2026/PMSR-' + fifa.document + '.pdf');
  const firstTeam = fifa.document.includes('-ESP-V-');
  assert.equal(breaks.page, firstTeam ? 10 : 11, 'Line Breaks page');
  assert.equal(offers.page, fifa.speedPage - (firstTeam ? 7 : 6), 'Offers & Receptions page');
  assert.deepEqual([breaks.attempted, breaks.completed, offers.total, offers.received], controls[index]);

  // FIFA breaks down attempts, not completions. These are not progressive passes.
  assert.equal(sum(breaks.direction, ['through', 'around', 'over']), breaks.attempted);
  assert.equal(sum(breaks.distribution, ['pass', 'cross', 'ball_progression']), breaks.attempted);
  const units = sum(breaks.four_units, ['attacking', 'attacking_midfield', 'midfield', 'defensive'])
    + sum(breaks.three_units, ['attacking', 'midfield', 'defensive'])
    + sum(breaks.two_units, ['midfield', 'defensive']);
  assert.equal(units, breaks.attempted);
  const moves = ['in_front', 'in_between', 'out_to_in', 'in_to_out', 'in_behind', 'no_movement'];
  assert.equal(sum(offers.movement, moves), offers.total);
}

test('FIFA line breaks and offers reconcile for all eight appearances in fixture order', () => {
  assert.equal(progression.length, controls.length);
  progression.forEach(verify);
  const total = select => progression.reduce((n, row) => n + select(row), 0);
  assert.equal(total(row => row.line_breaks.completed), 49);
  assert.equal(total(row => row.line_breaks.distribution.ball_progression), 24);
  assert.equal(total(row => row.offers.movement.in_behind), 118);
  assert.equal(total(row => row.offers.received), 139);
});

test('FIFA evidence rejects wrong pages, missing zeros and miscopied splits', () => {
  const row = structuredClone(progression[5]);
  row.offers.page = 44;
  assert.throws(() => verify(row, 5), /Offers & Receptions page/);
  const opener = structuredClone(progression[0]);
  opener.offers.movement.in_between = null;
  assert.throws(() => verify(opener, 0), /Missing or invalid count/);
  const final = structuredClone(progression[7]);
  final.line_breaks.distribution.pass++;
  assert.throws(() => verify(final, 7), assert.AssertionError);
});
