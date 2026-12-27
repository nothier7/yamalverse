import assert from 'node:assert/strict';
import test from 'node:test';
import { worldCupMoments } from '../src/app/competitions/worldCupMoments.ts';
import progression from './backfills/fifa-progression.json' with { type: 'json' };
import details from './backfills/fifa-progressions-detail.json' with { type: 'json' };

// Spain #19, read across each "In Possession - Distributions" row:
// line break attempts/completions are fixture controls, followed by FIFA ball progressions.
const controls = [[7,4,5], [11,5,7], [4,2,16], [6,5,17], [12,9,9], [18,13,12], [7,5,8], [9,6,12]];

function verify(row, index) {
  const { id, fifa } = worldCupMoments[index];
  const { source, line_breaks: breaks, offers } = progression[index];
  assert.equal(row.id, id);
  assert.equal(row.id, progression[index].id);
  assert.equal(row.source, source);
  assert.equal(row.page, offers.page - 1, 'Incorrect distribution page');
  assert.equal(row.page, fifa.speedPage - (fifa.document.includes('-ESP-V-') ? 8 : 7));
  assert.deepEqual([breaks.attempted, breaks.completed, row.ball_progressions], controls[index]);
  assert.ok([row.take_ons, row.step_ins].every(n => Number.isSafeInteger(n) && n >= 0), 'Unreported count');
  assert.equal(row.take_ons + row.step_ins, row.ball_progressions, 'Progression split');
  assert.ok(breaks.distribution.ball_progression <= row.ball_progressions);
}

test('FIFA ball progressions match the eight Spain reports, separate from line-breaking progressions', () => {
  assert.equal(details.reports.length, controls.length);
  details.reports.forEach(verify);
  const sum = key => details.reports.reduce((total, r) => total + r[key], 0);
  assert.deepEqual([sum('ball_progressions'), sum('take_ons'), sum('step_ins')], [86, 77, 9]);
});

test('reject missing zeroes, incorrect splits, wrong reports and the regular page in the Belgium ALT file', () => {
  const [first, second, , , , belgium] = details.reports;
  assert.throws(() => verify({ ...first, step_ins: null }, 0), /Unreported count/);
  assert.throws(() => verify({ ...first, take_ons: 4 }, 0), /Progression split/);
  assert.throws(() => verify({ ...first, source: second.source }, 0), assert.AssertionError);
  assert.throws(() => verify({ ...belgium, page: 43 }, 5), /Incorrect distribution page/);
});
