import { buildStatsPeriods } from '../statsPeriods';
import supabase from '../supabaseClient';

type MatchPeriod = Parameters<typeof buildStatsPeriods>[0][number];
type StatsPeriods = ReturnType<typeof buildStatsPeriods>;

const PAGE_SIZE = 500;
const CACHE_MS = 5 * 60 * 1000;
let cached: { value: StatsPeriods; expiresAt: number } | undefined;
let pending: Promise<StatsPeriods | null> | undefined;

async function loadStatsPeriods(): Promise<StatsPeriods | null> {
  const rows: MatchPeriod[] = [];

  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from('yamal_matches')
      .select('season, year')
      .order('id')
      .range(from, from + PAGE_SIZE - 1)
      .returns<MatchPeriod[]>();

    if (error) {
      console.error('Error loading stats periods:', error.message);
      return null;
    }

    rows.push(...data);
    if (data.length < PAGE_SIZE) return buildStatsPeriods(rows);
  }
}

export function getStatsPeriods(): Promise<StatsPeriods | null> {
  if (cached && Date.now() < cached.expiresAt) return Promise.resolve(cached.value);

  pending ??= loadStatsPeriods()
    .then((value) => {
      if (value) cached = { value, expiresAt: Date.now() + CACHE_MS };
      return value;
    })
    .catch(() => null)
    .finally(() => { pending = undefined; });

  return pending;
}
