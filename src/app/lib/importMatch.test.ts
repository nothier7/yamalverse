import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';

function dryRun(changes: Record<string, unknown>) {
  const input = {
    finished: true, team: 'Barcelona', opponent: 'Real Betis', date: '2024-01-01', location: 'Away',
    season: '2023/24', competition: 'Copa del Rey', round: 'Round of 32', minutes: 8,
    start: false, position: 'RW', teamGoals: 1, opponentGoals: 0, goals: 0, assists: 0,
    yellow_cards: 0, red_cards: 0, shots_total: 0, shots_on_target: 0, passes_completed: 1,
    passes_attempted: 2, touches: 4, penalty_attempts: 0, penalty_goals: 0, blocks: 0,
    tackles: 0, interceptions: 0, take_ons_attempted: 0, take_ons_successful: 0, xg: 0, xa: 0,
    sourceUrl: 'https://www.sofascore.com/football/match/fixture/test#id:1', ...changes,
  };
  return spawnSync(process.execPath, ['scripts/import-yamal-match.mjs'], {
    input: JSON.stringify(input), encoding: 'utf8', env: { NODE_ENV: 'test' },
  });
}

test('a short cup appearance needs no invented rating or award decision', () => {
  const result = dryRun({});
  assert.equal(result.status, 0, result.stderr);
  const { row, status } = JSON.parse(result.stdout);
  assert.equal(status, 'dry_run');
  assert.equal(row.rating, null);
  assert.equal(row.motm, null);
  assert.equal(row.opponent, 'Betis');
  assert.equal(row.result_score, '1-0');
});

test('rejects placeholder ratings and distinguishes a verified non-award', () => {
  assert.notEqual(dryRun({ rating: 0 }).status, 0);
  assert.equal(JSON.parse(dryRun({ motm: false, rating: 7 }).stdout).row.motm, false);
});

test('normalizes ranked club names and disallows the previous season after July', () => {
  const match = { date: '2025-09-10', season: '2025/26', opponent: 'Real Madrid CF' };
  assert.match(dryRun({ ...match, season: '2024/25' }).stderr, /Invalid season/);
  for (const [opponent, expected] of [['Real Madrid CF', 'Real Madrid'], ['FC Bayern München', 'Bayern Munich'],
    ['Paris Saint Germain', 'Paris S-G'], ['Atlético de Madrid', 'Atletico Madrid']]) {
    const result = dryRun({ ...match, opponent });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(JSON.parse(result.stdout).row.opponent, expected);
  }
});

test('the assists field means Opta goal assists, never a fantasy or secondary count', () => {
  for (const assistDefinition of ['fantasy','second-assist','unknown']) {
    const result = dryRun({ assists: 1, assistDefinition });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Opta goal assists/);
  }
  const standard = dryRun({ assists: 1, assistDefinition: 'opta' });
  assert.equal(standard.status, 0, standard.stderr);
  assert.equal(JSON.parse(standard.stdout).row.assists, 1);
});

test('recovery imports keep verified zero and require both source and count', () => {
  const valid = { ball_recoveries: 0, ball_recoveries_source_url: 'https://www.fotmob.com/match/3918249?player=1467236' };
  assert.equal(JSON.parse(dryRun(valid).stdout).row.ball_recoveries, 0);
  for (const ball_recoveries of [-1, 0.1, null]) assert.notEqual(dryRun({ ...valid, ball_recoveries }).status, 0);
  assert.notEqual(dryRun({ ball_recoveries: 0 }).status, 0);
  assert.notEqual(dryRun({ ...valid, ball_recoveries_source_url: valid.ball_recoveries_source_url + '1' }).status, 0);
});

const expectedUrl = 'https://www.fotmob.com/match/3918249?player=1467236';

test('FotMob imports preserve explicit zero and leave missing provider values unknown', () => {
  const legacy = dryRun({ xg: 0.4, xa: 0.2 });
  assert.equal(legacy.status, 0, legacy.stderr);
  const legacyRow = JSON.parse(legacy.stdout).row;
  for (const key of ['fotmob_xg', 'fotmob_npxg', 'fotmob_xa', 'expected_source_url']) {
    assert.equal(Object.hasOwn(legacyRow, key), false);
  }

  const partial = dryRun({ xg: 0.4, xa: 0.2, fotmob_xa: 0, expected_source_url: expectedUrl });
  assert.equal(partial.status, 0, partial.stderr);
  assert.deepEqual(JSON.parse(partial.stdout).row, {
    ...legacyRow, fotmob_xg: null, fotmob_npxg: null, fotmob_xa: 0, expected_source_url: expectedUrl,
  });
  const sourced = { ball_recoveries: 0, ball_recoveries_source_url: expectedUrl, expected_source_url: expectedUrl };
  const reported = dryRun({ ...sourced, fotmob_xg: 0.35, fotmob_npxg: 0.35, fotmob_xa: 0.33 });
  assert.equal(reported.status, 0, reported.stderr);
  const row = JSON.parse(reported.stdout).row;
  assert.deepEqual([row.fotmob_xg, row.fotmob_npxg, row.fotmob_xa], [0.35, 0.35, 0.33]);
  assert.equal(JSON.parse(dryRun({ ...sourced, fotmob_xg: 0.35 }).stdout).row.fotmob_npxg, null);
});

test('FotMob imports reject missing, malformed and conflicting player reports', () => {
  for (const expected_source_url of [undefined, expectedUrl + '&other=1', expectedUrl.replace('1467236', '1'),
    expectedUrl.replace('3918249', '0'), expectedUrl.replace('www.fotmob.com', 'example.com'), [expectedUrl]]) {
    assert.notEqual(dryRun({ expected_source_url, fotmob_xg: 0 }).status, 0);
  }
  assert.notEqual(dryRun({ expected_source_url: expectedUrl }).status, 0);
  assert.notEqual(dryRun({ fotmob_xa: 0.3, expected_source_url: expectedUrl, ball_recoveries: 1,
    ball_recoveries_source_url: expectedUrl.replace('3918249', '3918250') }).status, 0);
});

test('FotMob imports reject invalid observations even alongside a valid field', () => {
  const valid = { expected_source_url: expectedUrl, fotmob_xg: 30, fotmob_npxg: 0, fotmob_xa: 0 };
  assert.equal(dryRun(valid).status, 0);
  for (const invalid of [
    { fotmob_xg: 30.01 }, { fotmob_xa: -1 }, { fotmob_xa: '0' }, { fotmob_npxg: false },
    { fotmob_xg: null }, { fotmob_xg: 0.1, fotmob_npxg: 0.11 },
  ]) assert.notEqual(dryRun({ ...valid, ...invalid }).status, 0);
});
