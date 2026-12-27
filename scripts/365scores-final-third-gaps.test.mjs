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
// Additional game IDs from the teams' 365Scores results and head-to-head listings.
for (const [id, gameId] of [
  [128, 3578174], [133, 3660367], [134, 3660392], [135, 3832707], [136, 3939413], [137, 3832719],
  [140, 3939438], [141, 3832751], [142, 3832756], [144, 3832769], [148, 3660454], [149, 3660477],
  [151, 3939478], [152, 3832808], [153, 3832818], [154, 3939502], [155, 3832835], [157, 3832851],
  [160, 3833254], [165, 3833279], [166, 3833293], [171, 3833328], [174, 3833339], [175, 4063400],
  [177, 4063401], [186, 4022910], [189, 4157436], [191, 4168738], [194, 4147497], [197, 4051144],
  [198, 4051168], [204, 4216319], [206, 4051207], [279, 4468942], [307, 4627904], [310, 4749273],
]) sources.set(id, gameId);
const competitions = {
  'La Liga': 11, 'Champions Lg': 572, 'UEFA Euro Qualifying': 6071, 'UEFA Euro': 6316,
  'UEFA Nations League': 7016, 'Friendlies (M)': 570, 'Supercopa de Espana': 15, 'FIFA World Cup': 5930,
};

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

test('each missing FotMob final-third count has exactly one separate, verified zero', () => {
  assert.equal(evidence.athleteId, shots.athleteId);
  assert.equal(evidence.memberId, shots.memberId);
  const gaps = possession.filter(r => r.date <= evidence.through && r.passes_into_final_third === null);
  assert.equal(gaps.length, 27);
  assert.deepEqual(evidence.reports.map(r => r.id), gaps.map(r => r.id));
  for (const row of evidence.reports) {
    verify(row, true);
    assert.equal(row.passes_into_final_third, 0);
    assert.ok(evidence.controls.some(c => c.competitionId === row.competitionId && c.teamId === row.teamId));
  }
});

test('positive counts reconcile across both providers in all eight competitions', () => {
  assert.deepEqual(new Set(evidence.controls.map(r => r.competition)), new Set(Object.keys(competitions)));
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
