import assert from 'node:assert/strict';
import test from 'node:test';
import { previewVersion } from './matchPreview.ts';
import { buildingMatches, matchParams, readBuildMatches } from './matchStatic.ts';
import type { MatchDetail } from './queries/getMatchDetail';

const row: MatchDetail = {
  id: 158, team: 'Barcelona', opponent: 'Girona', date: '2025-01-01', competition: 'La Liga',
  type: 'Club', season: '2024/25', year: 2025, location: 'Away', round: null, result_score: '1–0',
  result_outcome: 'W', rating: null, minutes: 50, goals: 0, assists: 1, start: false,
  position: 'RW', motm: null, yellow_cards: 0, red_cards: 0, touches: 31, shots_total: 0,
  shots_on_target: 0, penalty_attempts: 0, penalty_goals: 0, xg: 0, npxg: 0, xa: 0.35,
  take_ons_attempted: 3, take_ons_successful: 2, passes_attempted: 20, passes_completed: 18,
  pass_completion_pct: 90, progressive_passes: null, progressive_carries: null, pitchapi_match_id: null,
  pitchapi_progressive_passes: null, pitchapi_progressive_carries: null,
  blocks: 0, tackles: 1, interceptions: 1,
};
const version = previewVersion(row);
const manifest = JSON.stringify({ [row.id]: version });

test('only build and standalone rendering can consult the checked on-disk matches', () => {
  assert.equal(buildingMatches({ NEXT_PHASE: 'phase-production-build' }), true);
  assert.equal(buildingMatches({ YV_PRERENDER_SHELL: 'true' }), true);
  assert.equal(buildingMatches({ NODE_ENV: 'production' }), false);
  for (const YV_ENVIRONMENT of ['staging', 'production']) {
    assert.equal(buildingMatches({ YV_ENVIRONMENT, YV_PRERENDER_SHELL: 'true' }), false);
  }
});

test('all routes use the same canonical IDs, leaving future games for runtime', () => {
  assert.deepEqual(matchParams('{}'), []);
  assert.deepEqual(matchParams(manifest), [{ id: '158' }]);
  for (const id of ['0', '01', '-4', '1.0', '2147483648', '__proto__', '157/../158']) {
    assert.throws(() => matchParams(JSON.stringify({ [id]: version })));
  }
  for (const value of ['[]', 'null', '{"158":"bad"}', '{"158":200}']) {
    assert.throws(() => matchParams(value));
  }
});

test('the build snapshot preserves missing values and rejects bad rows or stale card data', () => {
  assert.deepEqual(readBuildMatches(JSON.stringify([row]), manifest).get(158), row);
  for (const invalid of [null, [], [null], [{}], [{ ...row, id: 159 }], [{ ...row, tackles: '2' }],
    [{ ...row, assists: 2 }], [{ ...row, date: 'not-a-date' }], [row, row]]) {
    assert.throws(() => readBuildMatches(JSON.stringify(invalid), manifest));
  }
  const two = JSON.stringify({ 158: version, 159: previewVersion({ ...row, id: 159 }) });
  assert.throws(() => readBuildMatches(JSON.stringify([row, row]), two));
});
