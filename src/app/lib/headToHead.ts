import { getMatchOutcome, readMatchRating } from './matchSummary.ts';
import { profileForOpponent, type OpponentProfile } from './opponents.ts';
import type { MatchLogRow } from './queries/getMatchLog';
import { getTeamPeriods, summarizeTeamMatches } from './teamStats.ts';

export function buildHeadToHead(profile: OpponentProfile, rows: readonly MatchLogRow[]) {
  const matches = rows
    .filter(({ opponent, type }) => opponent && profileForOpponent(opponent, type)?.slug === profile.slug)
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  if (!matches.length) return null;

  const results = { wins: 0, draws: 0, losses: 0, unknown: 0 };
  const rated: { match: MatchLogRow; rating: number }[] = [];
  let ratingSum = 0;
  for (const match of matches) {
    switch (getMatchOutcome(match.result_outcome)?.code) {
      case 'W': results.wins++; break;
      case 'D': results.draws++; break;
      case 'L': results.losses++; break;
      default: results.unknown++;
    }
    const rating = readMatchRating(match.rating);
    if (rating !== null && rating >= 0 && rating <= 10) {
      rated.push({ match, rating });
      ratingSum += rating;
    }
  }

  return {
    matches,
    totals: summarizeTeamMatches(matches),
    results,
    ratings: { average: rated.length ? ratingSum / rated.length : null, count: rated.length },
    best: rated.length < 2 ? [] : rated.sort((a, b) => b.rating - a.rating).slice(0, 3).map(({ match }) => match),
    periods: getTeamPeriods(matches, profile.type).map((period) => ({
      label: period.label,
      totals: summarizeTeamMatches(period.matches),
    })),
  };
}

export type HeadToHead = NonNullable<ReturnType<typeof buildHeadToHead>>;
