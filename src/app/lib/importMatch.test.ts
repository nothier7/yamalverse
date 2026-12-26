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
