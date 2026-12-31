import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';

const source = 'data:text/javascript,' + encodeURIComponent(`
  export default {};
  export const replica = {};
  export async function publicMatches() { return replica.rows; }
`);
const { default: supabase, replica } = await import(source);
const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === '../supabaseClient' || specifier === './publicMatches') {
      return { url: source, shortCircuit: true };
    }
    if (specifier.startsWith('.') && !/\.\w+$/.test(specifier)) return nextResolve(specifier + '.ts', context);
    return nextResolve(specifier, context);
  },
});
const { getMotmStats } = await import('../src/app/lib/queries/getMotmStats.ts');
hooks.deregister();

test('MOTM filters receive only totals, with identical replica and paginated fallback evidence', async () => {
  const qualifying = {
    id: 133, date: '2023-09-08', team: 'Spain', opponent: 'Georgia', result_score: '7–1',
    competition: 'UEFA Euro Qualifying', motm: null, season: '2023/24', year: 2023,
  };
  const unknown = Array.from({ length: 499 }, (_, i) => ({
    ...qualifying, id: 200 + i, date: '2022-11-15', season: '2022/23', year: 2022,
  }));
  const rows = [qualifying, ...unknown, {
    ...qualifying, id: 701, date: '2024-03-10', year: 2024, competition: 'Friendly', motm: true,
  }];
  replica.rows = rows;
  supabase.from = () => assert.fail('Healthy replica should work without Supabase');
  const result = await getMotmStats();
  const empty = { competition: 'All Competitions', motmCount: 0, totalGames: 0, motmPercent: 0 };
  const win = { ...empty, motmCount: 1, totalGames: 1, motmPercent: 100 };
  const loss = { ...empty, totalGames: 1 };
  const friendly = { ...win, competition: 'Friendlies (M)' };
  const qualifier = { ...loss, competition: 'UEFA Euro Qualifying' };
  const all = [{ ...win, totalGames: 2, motmPercent: 50 }, qualifier, friendly];
  assert.deepEqual(result, {
    periods: { seasons: ['2022/23', '2023/24'], years: [2022, 2023, 2024] },
    all,
    seasons: { '2022/23': [empty], '2023/24': all },
    years: { 2022: [empty], 2023: [loss, qualifier], 2024: [win, friendly] },
  });

  replica.rows = null;
  supabase.from = () => ({
    select(fields) { this.keys = fields.split(','); return this; },
    order() { return this; },
    range(start, end) { this.page = rows.slice(start, end + 1); return this; },
    returns() {
      return { data: this.page.map(row => Object.fromEntries(this.keys.map(key => [key, row[key]]))), error: null };
    },
  });
  assert.deepEqual(await getMotmStats(), result);
});
