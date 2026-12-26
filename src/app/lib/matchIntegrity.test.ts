import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import reviewed from '../../../scripts/backfills/reviewed-corrections-001.json' with { type: 'json' };
import { matchIntegrity, type MatchLine } from './matchIntegrity.ts';

const girona: MatchLine = {
  team: 'Barcelona', date: '2025-10-18', season: '2025/26', competition: 'La Liga', round: 'Matchweek 9',
  minutes: 64, goals: 0, assists: 1, shots_total: 6, shots_on_target: 1, touches: 59,
  passes_completed: 26, passes_attempted: 32, pass_completion_pct: 81, xg: 0.24, xa: 0.21,
  take_ons_attempted: 9, take_ons_successful: 5,
};
const history = [{ ...girona, id: 262 }];
const check = (delta: Partial<MatchLine>) => matchIntegrity({ ...girona, ...delta }, [], []);

test('checks pass totals, tolerates rounding and never fills an unknown count', () => {
  for (const pass_completion_pct of [81, 81.25, 81.3, null]) {
    assert.deepEqual(check({ pass_completion_pct }).errors, []);
  }
  assert.deepEqual(check({ passes_completed: 1, passes_attempted: 8, pass_completion_pct: 13 }).errors, []);
  assert.deepEqual(check({ passes_attempted: null }).errors, []);
  for (const invalid of [
    { pass_completion_pct: 83 }, { passes_attempted: 25 }, { passes_attempted: -1 },
    { passes_completed: 44, passes_attempted: 80, pass_completion_pct: 80 },
    { passes_completed: 0, passes_attempted: 0, pass_completion_pct: 0.1 },
    { goals: 2, shots_on_target: 1 },
  ]) assert.equal(check(invalid).errors.length, 1);
});

test('flags the #262/263/271 copied block across competitions, independent of minutes, touches and pass %', () => {
  const olympiacos = { ...girona, id: 263, date: '2025-10-21', competition: 'Champions Lg',
    minutes: 74, goals: 1, take_ons_attempted: 10, pass_completion_pct: 84 };
  const atletico = { ...girona, date: '2025-12-02', round: 'Matchweek 15', minutes: 90, touches: 99,
    take_ons_attempted: 4, take_ons_successful: 2, assists: 0, pass_completion_pct: 83 };
  const result = matchIntegrity(atletico, [...history, olympiacos], []);
  assert.deepEqual(result.review.map(item => item.code), ['duplicate-line:262', 'duplicate-line:263']);
  assert.equal(result.errors.length, 1);
  assert.deepEqual(matchIntegrity(girona, history, []).review, []);
  assert.deepEqual(matchIntegrity({ ...atletico, xa: null }, history, []).review, []);
  assert.deepEqual(matchIntegrity({ ...atletico, shots_total: 3 }, history, []).review, []);
});

test('uses reviewed matchweeks and season-scoped uniqueness, never date or appearance order', () => {
  const moved = { ...girona, date: '2025-12-02', round: 'Round 19', passes_completed: 24, pass_completion_pct: 75 };
  const verified = [{ ...moved, after: { round: 'Matchweek 19' } }];
  const later = [{ ...girona, id: 273, date: '2025-12-06', round: 'Matchweek 15' }];
  assert.deepEqual(matchIntegrity(moved, later, verified).errors, []);
  assert.match(matchIntegrity({ ...moved, round: 'Matchweek 15' }, [], verified).errors.join(), /expected Matchweek 19/);
  assert.match(matchIntegrity({ ...moved, round: 'Round 15' }, later, []).errors.join(), /#273/);
  assert.deepEqual(matchIntegrity({ ...moved, round: 'Round 15', season: '2024/25' }, later, []).errors, []);
  for (const round of ['Round 0', 'Matchweek 39', 'Matchweek 2.5', 'Group stage', null]) {
    assert.equal(check({ round }).errors.length, 1);
  }
  for (const round of ['Round 1', 'Matchweek 38']) assert.deepEqual(check({ round }).errors, []);
  assert.deepEqual(check({ competition: 'Champions Lg', round: 'League Phase' }).errors, []);
});

test('the August 2026 reschedule uses official week numbers even on an empty archive', () => {
  for (const [date, official, chronological] of [
    ['2026-08-23', 'Matchweek 2', 'Matchweek 1'],
    ['2026-08-27', 'Matchweek 1', 'Matchweek 2'],
  ]) {
    const match = { ...girona, season: '2026/27', date, round: official };
    assert.deepEqual(matchIntegrity(match, [], reviewed).errors, []);
    assert.match(matchIntegrity({ ...match, round: chronological }, [], reviewed).errors.join(), new RegExp('expected ' + official));
  }
});

test('separates potentially rounded or placeholder zeroes from legitimate cameos and missing data', () => {
  const zero = { minutes: 3, passes_attempted: 0, passes_completed: 0, pass_completion_pct: 0, touches: 0,
    take_ons_attempted: 0, take_ons_successful: 0, shots_total: 0, shots_on_target: 0, assists: 0, xg: 0, xa: 0 };
  assert.deepEqual(check(zero), { errors: [], review: [] });
  assert.deepEqual(check({ xg: null, xa: null, touches: null, passes_attempted: null }).review, []);
  const result = check({ ...zero, minutes: 90, shots_total: 2, assists: 1 });
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.review.map(item => item.code), ['zero-touches', 'zero-pass-attempts', 'zero-xg', 'zero-xa']);
  const cameo = { ...girona, ...zero, passes_completed: 9, passes_attempted: 9, pass_completion_pct: 100, touches: 13 };
  assert.deepEqual(matchIntegrity(cameo, [{ ...cameo, date: '2024-03-17', id: 171 }], []).review, []);
});

// Exercise the actual CLI with an in-memory PostgREST stand-in. A POST marker
// catches regressions where a conflict is diagnosed only after publication.
function publish(changes: Record<string, unknown>, collision = false) {
  const input = {
    ...girona, date: '2025-10-21', competition: 'Champions Lg', round: 'League Phase',
    finished: true, opponent: 'Olympiacos', location: 'Home', start: true, position: 'RW',
    teamGoals: 6, opponentGoals: 1, yellow_cards: 0, red_cards: 0, tackles: 2, blocks: 0,
    interceptions: 0, penalty_goals: 0, penalty_attempts: 0,
    sourceUrl: 'https://www.sofascore.com/football/match/fixture/test#id:1', ...changes,
  };
  const stub = `
    const archive = ${JSON.stringify(history)};
    let collision = ${collision};
    let stored;
    globalThis.fetch = async ({ searchParams }, { method, body }) => {
      if (method === 'POST') {
        console.error('POST attempted');
        if (collision) {
          archive.unshift({ ...archive[0], id: 263, date: '2025-10-20', round: 'Matchweek 10', shots_total: 4 });
          collision = false;
          return Response.json([]);
        }
        stored = JSON.parse(body);
        return Response.json([stored]);
      }
      if (searchParams.has('team')) return Response.json(stored ? [stored] : []);
      const upper = Number(searchParams.get('id')?.slice(3) ?? Infinity);
      return Response.json(archive.filter(row => row.id < upper).slice(0, 1));
    };
    process.argv = ['node', 'import-yamal-match.mjs', '--write'];
    await import('./scripts/import-yamal-match.mjs');
  `;
  return spawnSync(process.execPath, ['--experimental-strip-types', '--input-type=module', '--eval', stub], {
    input: JSON.stringify(input), encoding: 'utf8', env: {
      NODE_ENV: 'test', NEXT_PUBLIC_SUPABASE_URL: 'https://test.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'test',
    },
  });
}

test('blocks writes on hard errors or unreviewed anomalies, even with an unrelated review note', () => {
  const league = { competition: 'La Liga', round: 'Round 9' };
  for (const [changes, message] of [
    [{ pass_completion_pct: 84 }, /Pass percentage/],
    [league, /already recorded/],
    [{ ...league, date: '2025-12-02', round: 'Round 15' }, /expected Matchweek 19/],
    [{}, /duplicate-line:262/],
    [{ xg: 0, touches: 67 }, /zero-xg/],
    [{ integrityReview: true }, /Unexpected integrityReview/],
    [{ integrityReview: { '*': { date: '2025-10-21', reason: 'Allow every flag' } } }, /Unexpected integrityReview/],
    [{ integrityReview: { 'duplicate-line:262': { date: '2025-10-18', reason: 'A different match' } } }, /duplicate-line:262/],
    [{ integrityReview: { 'duplicate-line:262': { date: '2025-10-21', reason: 'yes' } } }, /duplicate-line:262/],
  ] as const) {
    const result = publish(changes);
    assert.equal(result.status, 1);
    assert.match(result.stderr, message);
    assert.doesNotMatch(result.stderr, /POST attempted/);
  }
});

test('allows a specific source review without writing review notes into the match row', () => {
  const integrityReview = { 'duplicate-line:262': { date: '2025-10-21', reason: 'Checked both blocks in the final player reports' } };
  const result = publish({ integrityReview });
  assert.equal(result.status, 0, result.stderr);
  const saved = JSON.parse(result.stdout);
  assert.equal(saved.status, 'inserted');
  assert.equal(saved.archiveChecked, true);
  assert.deepEqual(saved.integrityReview, integrityReview);
  assert.equal(saved.row.integrityReview, undefined);
});

test('the importer distinguishes unreported progression from a verified zero', () => {
  const missing = publish({ shots_total: 3 });
  assert.equal(missing.status, 0, missing.stderr);
  assert.equal(JSON.parse(missing.stdout).row.progressive_passes, null);
  const zero = publish({ shots_total: 3, progressive_passes: 0 });
  assert.match(zero.stderr, /verify-progressive-zero/);
  assert.doesNotMatch(zero.stderr, /POST attempted/);
  const verified = publish({ shots_total: 3, progressive_passes: 0, integrityReview: {
    'verify-progressive-zero': { date: '2025-10-21', reason: 'Explicit zero in the match report' },
  } });
  assert.equal(verified.status, 0, verified.stderr);
  assert.equal(JSON.parse(verified.stdout).row.progressive_passes, 0);
  assert.match(publish({ shots_total: 3, progressive_passes: 27 }).stderr, /exceed completed/);
});

test('a concurrent insert forces the next ID attempt through the preflight again', () => {
  const result = publish({ competition: 'La Liga', round: 'Round 10', shots_total: 3 }, true);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /already recorded on #263/);
  assert.equal(result.stderr.match(/POST attempted/g)?.length, 1);
});
