import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';

// Load the real queries, React cache, projection and archive review. Only
// replace the two IO boundaries; a test cannot reach either live database.
const services = 'data:text/javascript,' + encodeURIComponent(`
  export default {};
  export const replica = {};
  export async function publicMatches() { return replica.rows; }
`);
const { default: supabase, replica } = await import(services);
const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL?.includes('/src/app/lib/') && specifier.startsWith('.')) {
      if (specifier === '../supabaseClient' || specifier === './publicMatches') {
        return { url: services, shortCircuit: true };
      }
      if (!/\.\w+$/.test(specifier)) return nextResolve(specifier + '.ts', context);
    }
    return nextResolve(specifier, context);
  },
});
const logs = await import('../src/app/lib/queries/getMatchLog.ts');
const { getAllTimeTeamStats } = await import('../src/app/lib/queries/getAllTimeTeamStats.ts');
hooks.deregister();

const match = {
  id: 9002, date: '2026-03-11', team: 'Spain', opponent: 'France', competition: 'Friendly',
  type: 'International', location: 'Home', year: 2026, round: null, season: null,
  goals: 1, assists: 0, minutes: 60, result_score: '2-0', result_outcome: 'W',
  yellow_cards: 0, red_cards: null, rating: '8.4', take_ons_successful: 3, take_ons_attempted: 5,
};
const performance = {
  key_passes: 2, big_chances_created: null, duels_won: 4, duels_attempted: 7,
  fouls_drawn: 1, crosses_completed: 0, crosses_attempted: 2,
};
const shooting = {
  shots_total: 3, shots_on_target: 1, penalty_goals: 0, penalty_attempts: 0, touches: 56,
  xg: 0.3, npxg: 0.3, xa: null, fotmob_xg: null, fotmob_npxg: null, fotmob_xa: null,
  expected_source_url: null,
};
const passing = {
  passes_completed: 20, passes_attempted: 24, progressive_passes: null, progressive_carries: 3,
  pitchapi_match_id: 909, pitchapi_progressive_passes: 5, pitchapi_progressive_carries: null,
};
const defense = {
  tackles: 1, interceptions: 0, blocks: null, ball_recoveries: 4,
  ball_recoveries_source_url: 'https://example.org/recoveries',
};
const coverage = {
  ...performance, ...shooting, ...passing, ...defense, penalties_won: 0, motm: true,
  advanced_stats_source_url: 'https://example.org/stats',
};
const spain = Object.freeze({ ...match, ...coverage, unrelated_source_url: 'https://example.org/exclude' });
const club = Object.freeze({
  ...spain, id: 9001, team: 'Barcelona', type: 'Club', competition: 'La Liga',
  goals: null, assists: 2, rating: null, take_ons_successful: null, motm: false,
});
const earlier = Object.freeze({
  ...club, id: 9003, date: '2026-02-01', competition: null, goals: 2, assists: null, motm: null,
});
const archive = Object.freeze([spain, club, earlier]);

function useReplica(rows = archive) {
  replica.rows = rows;
  supabase.from = () => assert.fail('Unexpected database fallback');
}

function useLegacy(rows = [earlier, club, spain]) {
  replica.rows = null;
  supabase.from = table => {
    assert.equal(table, 'yamal_matches');
    let data = rows;
    let columns;
    const order = [];
    return {
      select(fields) { columns = fields.split(/,\s*/); return this; },
      eq(key, value) { data = data.filter(row => row[key] === value); return this; },
      in(key, values) { data = data.filter(row => values.includes(row[key])); return this; },
      order(key) { order.push(key); return this; },
      range(start, end) {
        assert.deepEqual(order, ['date', 'id']);
        data = data.slice(start, end + 1);
        return this;
      },
      returns() {
        return { data: data.map(row => Object.fromEntries(columns.map(key => [key, row[key]]))), error: null };
      },
    };
  };
}

for (const [name, extra] of Object.entries({
  getMatchLog: {},
  getPerformanceLog: { ...performance, key_passes: null },
  getShootingLog: shooting,
  getPassingLog: passing,
  getDefenseLog: defense,
  getCoverageLog: { ...coverage, key_passes: null },
})) {
  test(`${name}: replica preserves the legacy projection, order and reviewed values`, async () => {
    useLegacy();
    const legacy = await logs[name]();
    useReplica();
    const rows = await logs[name]();
    assert.deepEqual(rows, legacy);
    assert.deepEqual(rows.map(row => row.id), [9003, 9001, 9002]);
    assert.equal(rows[0].competition, null);
    assert.equal(rows[1].rating, null);
    // A raw key-pass count without any corresponding archive evidence is withheld.
    assert.deepEqual(rows[2], { ...match, ...extra, competition: 'Friendlies (M)' });
  });
}

test('a missing column falls back to the full paginated log; null is not missing', async () => {
  useLegacy(Array.from({ length: 501 }, (_, i) => ({ ...club, id: i + 1 })));
  const partial = { ...spain };
  delete partial.rating;
  replica.rows = [earlier, partial];
  const rows = await logs.getMatchLog();
  assert.equal(rows.length, 501);
  assert.equal(rows[0].id, 1);
  assert.equal(rows[500].id, 501);
  assert.equal(rows[500].rating, null);
});

for (const [filter, totals] of [
  [{ label: 'All' }, { appearances: 3, goals: 3, assists: 2, dribbles: 3, motm: 1 }],
  [{ label: 'Club', type: 'Club' }, { appearances: 2, goals: 2, assists: 2, dribbles: 0, motm: 0 }],
  [{ label: 'National', team: 'Spain', teams: [] }, { appearances: 1, goals: 1, assists: 0, dribbles: 3, motm: 1 }],
  [{ label: 'Multi', team: 'Spain', teams: ['Barcelona', 'Barça'] },
    { appearances: 2, goals: 2, assists: 2, dribbles: 0, motm: 0 }],
  [{ label: 'Excluded', type: 'International', teams: ['Barcelona'] },
    { appearances: 0, goals: 0, assists: 0, dribbles: 0, motm: 0 }],
]) {
  test(`career totals: ${filter.label} retains legacy filters and null handling`, async () => {
    useLegacy();
    const legacy = await getAllTimeTeamStats(filter);
    useReplica();
    const replicaStats = await getAllTimeTeamStats(filter);
    assert.deepEqual(replicaStats, legacy);
    assert.deepEqual(replicaStats, { team: filter.label, ...totals });
  });
}
