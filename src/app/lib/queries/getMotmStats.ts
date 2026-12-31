import { competitionKey } from '../competitionKey';
import { matchAward, type AwardFixture } from '../awardEvidence';
import { buildStatsPeriods } from '../statsPeriods';
import supabase from '../supabaseClient';
import type { MotmCompetitionStats } from '../../types/stats';
import { publicMatches } from './publicMatches';
import type { MatchLogRow } from './getMatchLog';

type Fixture = AwardFixture & Pick<MatchLogRow, 'season' | 'year'>;

const COMPETITION_ORDER = [
  'La Liga',
  'Copa del Rey',
  'Champions Lg',
  'Supercopa de Espana',
  'UEFA Euro',
  'UEFA Euro Qualifying',
  'UEFA Nations League',
  'Friendlies (M)',
  'World Cup',
];

const ALL_COMPETITIONS = 'All Competitions';

function buildStats(competition: string, motmCount: number, totalGames: number): MotmCompetitionStats {
  return {
    competition,
    motmCount,
    totalGames,
    motmPercent: totalGames > 0 ? Number(((motmCount / totalGames) * 100).toFixed(1)) : 0,
  };
}

async function loadFixtures(): Promise<readonly Fixture[] | null> {
  const snapshot = await publicMatches();
  if (snapshot) return snapshot;

  const rows: Fixture[] = [];
  const size = 500;
  for (let start = 0; ; start += size) {
    const { data, error } = await supabase.from('yamal_matches')
      .select('id,date,team,opponent,competition,result_score,motm,season,year')
      .order('id')
      .range(start, start + size - 1)
      .returns<Fixture[]>();
    if (error) {
      console.error('Error fetching MOTM stats:', error.message);
      return null;
    }
    rows.push(...data);
    if (data.length < size) return rows;
  }
}

export async function getMotmStats() {
  const rows = await loadFixtures();
  if (!rows) return null;
  const periods = buildStatsPeriods(rows);
  return {
    periods,
    all: summarize(rows),
    seasons: Object.fromEntries(periods.seasons.map(season => [season, summarize(rows.filter(row => row.season === season))])),
    years: Object.fromEntries(periods.years.map(year => [year, summarize(rows.filter(row => row.year === year))])),
  };
}

function summarize(rows: readonly AwardFixture[]) {
  const competitionMap = new Map<string, { motmCount: number; totalGames: number }>();
  let totalMotm = 0;
  let totalGames = 0;

  for (const row of rows) {
    const award = matchAward(row);
    if (award === null) continue;
    const competition = competitionKey(row.competition || 'Other');
    const entry = competitionMap.get(competition) || { motmCount: 0, totalGames: 0 };

    entry.totalGames += 1;
    totalGames += 1;
    if (award) {
      entry.motmCount += 1;
      totalMotm += 1;
    }

    competitionMap.set(competition, entry);
  }

  const competitionStats = Array.from(competitionMap.entries()).map(([competition, stats]) =>
    buildStats(competition, stats.motmCount, stats.totalGames)
  );

  competitionStats.sort((a, b) => {
    const aIndex = COMPETITION_ORDER.indexOf(a.competition);
    const bIndex = COMPETITION_ORDER.indexOf(b.competition);

    if (aIndex === -1 && bIndex === -1) {
      return a.competition.localeCompare(b.competition);
    }
    if (aIndex === -1) return 1;
    if (bIndex === -1) return -1;
    return aIndex - bIndex;
  });

  const summary = buildStats(ALL_COMPETITIONS, totalMotm, totalGames);

  return [summary, ...competitionStats];
}
