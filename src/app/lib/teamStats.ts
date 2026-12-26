import type { MatchLogRow } from './queries/getMatchLog';

export type TeamStatsScope = NonNullable<MatchLogRow['type']>;
export type TeamStatsMatch = Pick<MatchLogRow, 'id' | 'date' | 'season' | 'year' | 'competition' | 'minutes' | 'goals' | 'assists'>;
export type ComparisonBasis = 'date' | 'appearances';
export type TeamPeriod = {
  label: string;
  startYear: number;
  matches: TeamStatsMatch[];
};
type ComparisonSlice = {
  period: TeamPeriod;
  matches: TeamStatsMatch[];
};
export type TeamComparison = {
  first: ComparisonSlice;
  second: ComparisonSlice;
} & (
  | { kind: 'date'; firstCutoff: string; secondCutoff: string }
  | { kind: 'appearances'; count: number }
);

const SEASON = /^\d{4}\/\d{2}$/;
export const MS_PER_DAY = 86_400_000;

export function getTeamPeriods(matches: readonly TeamStatsMatch[], scope: TeamStatsScope) {
  const byLabel = new Map<string, TeamPeriod>();
  for (const match of matches) {
    const label = scope === 'Club' ? match.season : match.year?.toString();
    if (!label || !(scope === 'Club' ? SEASON.test(label) : /^\d{4}$/.test(label))) continue;
    let period = byLabel.get(label);
    if (!period) {
      period = { label, startYear: Number(label.slice(0, 4)), matches: [] };
      byLabel.set(label, period);
    }
    period.matches.push(match);
  }
  return [...byLabel.values()]
    .map((period) => ({ ...period, matches: period.matches.sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id) }))
    .sort((a, b) => b.startYear - a.startYear);
}

export function summarizeTeamMatches(matches: readonly TeamStatsMatch[]) {
  let goals: number | null = 0;
  let assists: number | null = 0;
  let minutes: number | null = 0;
  for (const match of matches) {
    goals = goals !== null && match.goals !== null ? goals + match.goals : null;
    assists = assists !== null && match.assists !== null ? assists + match.assists : null;
    minutes = minutes !== null && match.minutes !== null ? minutes + match.minutes : null;
  }
  const contributions = goals !== null && assists !== null ? goals + assists : null;
  const per90 = contributions !== null && minutes !== null && minutes > 0 ? contributions * 90 / minutes : null;
  return { appearances: matches.length, goals, assists, minutes, contributions, per90 };
}

export function summarizeCompetitions(matches: readonly TeamStatsMatch[]) {
  const groups = new Map<string | null, TeamStatsMatch[]>();
  for (const match of matches) {
    const group = groups.get(match.competition);
    if (group) group.push(match);
    else groups.set(match.competition, [match]);
  }
  return [...groups].map(([competition, rows]) => ({ competition, ...summarizeTeamMatches(rows) }))
    .sort((a, b) => b.appearances - a.appearances || (a.competition ?? '').localeCompare(b.competition ?? ''));
}

export function shiftMatchYear(isoDate: string, years: number) {
  if (!years) return isoDate;
  const [year, month, day] = isoDate.split('-').map(Number);
  const shiftedYear = year + years;
  const lastDay = new Date(Date.UTC(shiftedYear, month, 0)).getUTCDate();
  return `${shiftedYear}-${String(month).padStart(2, '0')}-${String(Math.min(day, lastDay)).padStart(2, '0')}`;
}

export function compareTeamPeriods(first: TeamPeriod, second: TeamPeriod, basis: ComparisonBasis): TeamComparison | null {
  if (first.label === second.label || !first.matches.length || !second.matches.length) return null;
  if (basis === 'appearances') {
    const count = Math.min(first.matches.length, second.matches.length);
    return {
      kind: 'appearances', count,
      first: { period: first, matches: first.matches.slice(0, count) },
      second: { period: second, matches: second.matches.slice(0, count) },
    };
  }

  const latest = first.startYear > second.startYear ? first : second;
  const anchor = latest.matches.at(-1)?.date;
  if (!anchor) return null;
  const firstCutoff = shiftMatchYear(anchor, first.startYear - latest.startYear);
  const secondCutoff = shiftMatchYear(anchor, second.startYear - latest.startYear);
  return {
    kind: 'date', firstCutoff, secondCutoff,
    first: { period: first, matches: first.matches.filter(({ date }) => date <= firstCutoff) },
    second: { period: second, matches: second.matches.filter(({ date }) => date <= secondCutoff) },
  };
}

type PacePoint = { x: number; value: number };

export const paceMetrics = { contributions: 'G+A', goals: 'Goals', assists: 'Assists', minutes: 'Minutes' };
export type PaceMetric = keyof typeof paceMetrics;

// A leap-day match is not included in a non-leap year's Feb 28 cutoff.
function timelineDate(date: string, years: number) {
  const shifted = shiftMatchYear(date, years);
  const advance = date.endsWith('-02-29') && shifted.endsWith('-02-28');
  return Date.parse(shifted) + (advance ? MS_PER_DAY : 0);
}

export function getComparisonPace(comparison: TeamComparison, metric: PaceMetric = 'contributions') {
  const { first, second } = comparison;
  // Keep the timeline unchanged when the reader swaps the periods.
  const latestYear = Math.max(first.period.startYear, second.period.startYear);
  const shiftA = latestYear - first.period.startYear;
  const shiftB = latestYear - second.period.startYear;
  const top = comparison.kind === 'date'
    ? Date.parse(shiftA ? comparison.secondCutoff : comparison.firstCutoff) : comparison.count;
  const firstDate = first.matches[0]?.date;
  const secondDate = second.matches[0]?.date;
  const start = comparison.kind === 'date'
    ? Math.min(top, firstDate ? timelineDate(firstDate, shiftA) : top,
      secondDate ? timelineDate(secondDate, shiftB) : top) - MS_PER_DAY
    : 0;

  function series(slice: ComparisonSlice, years: number): PacePoint[] {
    if (!slice.matches.length) return [];
    const points: PacePoint[] = [{ x: start, value: 0 }];
    let sum = 0;
    for (const [index, match] of slice.matches.entries()) {
      const change = metric === 'contributions'
        ? (match.goals === null || match.assists === null ? null : match.goals + match.assists)
        : match[metric];
      if (change === null) return [];
      const x = comparison.kind === 'date' ? timelineDate(match.date, years) : index + 1;
      sum += change;
      points.push({ x, value: sum });
    }
    return [...points, { x: top, value: sum }];
  }

  return { start, end: top, first: series(first, shiftA), second: series(second, shiftB) };
}

export function teamMatchesHref(scope: TeamStatsScope, period: string | null, competition?: string) {
  const params = new URLSearchParams({ team: scope === 'Club' ? 'club' : 'international' });
  if (period) params.set(scope === 'Club' ? 'season' : 'year', period);
  if (competition) params.set('competition', competition);
  return `/matches?${params}`;
}
