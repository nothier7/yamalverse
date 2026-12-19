import { competitionLabel, getProgressionOptions } from './progression.ts';
import { summarizeCompetitions, summarizeTeamMatches, type TeamStatsMatch } from './teamStats.ts';

export function perGame(totals: ReturnType<typeof summarizeTeamMatches>) {
  const divide = (value: number | null) => value === null || !totals.appearances ? null : value / totals.appearances;
  return { goals: divide(totals.goals), assists: divide(totals.assists), contributions: divide(totals.contributions) };
}

function rateRow(competition: string, totals: ReturnType<typeof summarizeTeamMatches>) {
  const { appearances, goals, assists, minutes, per90 } = totals;
  return {
    competition,
    appearances,
    perGame: perGame(totals),
    goals: goals !== null && minutes !== null && minutes > 0 ? goals * 90 / minutes : null,
    assists: assists !== null && minutes !== null && minutes > 0 ? assists * 90 / minutes : null,
    contributions: per90,
  };
}

function rates(matches: readonly TeamStatsMatch[]) {
  if (!matches.length) return [];
  return [
    rateRow('All competitions', summarizeTeamMatches(matches)),
    ...summarizeCompetitions(matches).map((row) =>
      rateRow(row.competition ? competitionLabel(row.competition) : 'Unspecified competition', row)),
  ];
}

export function buildPer90(matches: readonly TeamStatsMatch[]) {
  const { seasons, years } = getProgressionOptions(matches);
  return {
    periods: { seasons: seasons.reverse(), years: years.reverse() },
    allTime: rates(matches),
    season: Object.fromEntries(seasons.map((season) => [season, rates(matches.filter((m) => m.season === season))])),
    year: Object.fromEntries(years.map((year) => [year, rates(matches.filter((m) => m.year === year))])),
  };
}

export type Per90Summary = ReturnType<typeof buildPer90>;
