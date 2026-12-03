type MatchPeriod = { season: string | null; year: number | null };

export const fallbackStatsPeriods = {
  seasons: ['2022/23', '2023/24', '2024/25', '2025/26', '2026/27'],
  years: [2023, 2024, 2025, 2026],
};

export function buildStatsPeriods(rows: readonly MatchPeriod[]) {
  const seasons = new Set<string>();
  const years = new Set<number>();

  for (const { season, year } of rows) {
    if (season && /^\d{4}\/\d{2}$/.test(season)) seasons.add(season);
    if (year !== null && Number.isInteger(year)) years.add(year);
  }

  return {
    seasons: seasons.size ? Array.from(seasons).sort() : fallbackStatsPeriods.seasons,
    years: years.size ? Array.from(years).sort((a, b) => a - b) : fallbackStatsPeriods.years,
  };
}
