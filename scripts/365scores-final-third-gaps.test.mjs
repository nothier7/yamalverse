import assert from 'node:assert/strict';
import test from 'node:test';
import evidence from './backfills/365scores-final-third-gaps.json' with { type: 'json' };
import shots from './backfills/365scores-shot-gaps.json' with { type: 'json' };
import calibration from './backfills/shot-calibration.json' with { type: 'json' };
import possession from './backfills/fotmob-possession.json' with { type: 'json' };
import passing from './backfills/fotmob-passing-context.json' with { type: 'json' };
import breaks from './backfills/fotmob-line-breaks.json' with { type: 'json' };

const fixtures = new Map(possession.map(r => [r.id, r]));
const passes = new Map([...passing.reports, ...breaks.reports].map(r => [r.id, r]));
const sources = new Map([...shots.reports, ...calibration.reports].map(r => [r.id, r.gameId]));
// Additional game IDs from the Barcelona and Spain results pages.
sources.set(279, 4468942);
sources.set(307, 4627904);
sources.set(310, 4749273);
const competitions = { 'Friendlies (M)': 570, 'Supercopa de Espana': 15, 'FIFA World Cup': 5930 };

function verify(row, gap) {
  const fixture = fixtures.get(row.id);
  const pass = passes.get(row.id);
  for (const key of ['date', 'team', 'opponent', 'competition', 'score', 'touches']) {
    assert.equal(row[key], fixture[key], key);
  }
  assert.equal(pass.url, fixture.url);
  assert.equal(row.passes_completed, pass.passes_completed);
  assert.equal(row.passes_attempted, pass.passes_attempted);
  assert.equal(row.teamId, row.team === 'Barcelona' ? 132 : 5050);
  assert.equal(row.competitionId, competitions[row.competition]);
  assert.equal(row.gameId, sources.get(row.id), 'Wrong 365Scores game');
  assert.equal(row.url, 'https://webws.365scores.com/web/game/?appTypeId=5&langId=1&timezoneName=UTC&userCountryId=1&gameId=' + row.gameId);
  const n = row.passes_into_final_third;
  assert.ok(Number.isSafeInteger(n) && n >= 0 && n <= row.passes_completed, 'Missing or invalid type 80');
  assert.equal(fixture.passes_into_final_third, gap ? null : n, 'Wrong source coverage');
  const control = row.positiveControl;
  assert.ok(control.player && control.memberId !== evidence.memberId &&
    Number.isSafeInteger(control.value) && control.value > 0, 'No positive teammate control');
}

test('five explicit final-third zeroes remain separate from the 27 missing FotMob reports', () => {
  assert.equal(evidence.athleteId, shots.athleteId);
  assert.equal(evidence.memberId, shots.memberId);
  assert.equal(possession.filter(r => r.date <= evidence.through && r.passes_into_final_third === null).length, 27);
  assert.deepEqual(evidence.reports.map(r => [r.id, r.passes_into_final_third, r.positiveControl.value]),
    [[185, 0, 22], [279, 0, 14], [307, 0, 20], [308, 0, 14], [310, 0, 12]]);
  for (const row of evidence.reports) {
    verify(row, true);
    assert.ok(evidence.controls.some(c => c.competitionId === row.competitionId && c.teamId === row.teamId));
  }
});

test('positive counts reconcile across both providers in all three competitions', () => {
  assert.deepEqual(evidence.controls.map(r => r.id), [158, 172, 173, 217, 218, 311, 312]);
  for (const row of evidence.controls) {
    verify(row, false);
    assert.ok(row.passes_into_final_third > 0);
  }
});

test('reject absent counts, all-zero controls, mismatched fixtures and already covered rows', () => {
  const [row, other] = evidence.reports;
  assert.throws(() => verify({ ...row, passes_into_final_third: null }, true), /invalid type 80/);
  assert.throws(() => verify({ ...row, positiveControl: { ...row.positiveControl, value: 0 } }, true), /teammate control/);
  assert.throws(() => verify({ ...row, gameId: other.gameId }, true), /Wrong 365Scores game/);
  assert.throws(() => verify(evidence.controls[0], true), /Wrong source coverage/);
});
