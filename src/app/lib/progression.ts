import { competitionKey } from './competitionKey.ts';
import type { RecentMatchRow } from './queries/getRecentMatches';

export type ProgressionMatch = Pick<RecentMatchRow,
  'id' | 'date' | 'team' | 'opponent' | 'competition' | 'result_score' | 'minutes' | 'goals' | 'assists' | 'rating'
> & {
  season: string | null;
  year: number | null;
  take_ons_successful: number | null;
};

type MatchPeriodRow = Pick<ProgressionMatch, 'season' | 'year' | 'competition'>;

export const PROGRESSION_METRICS = {
  ga: { label: 'Goals + assists', short: 'G+A', color: '#a5b4fc' },
  goals: { label: 'Goals', short: 'Goals', color: '#5eead4' },
  assists: { label: 'Assists', short: 'Assists', color: '#93c5fd' },
  dribbles: { label: 'Successful dribbles', short: 'Dribbles', color: '#c4b5fd' },
};

export type ProgressionMetric = keyof typeof PROGRESSION_METRICS;
export type ProgressionView = 'form' | 'career';
export type ProgressionPeriod = { kind: 'all' } | { kind: 'season'; value: string } | { kind: 'year'; value: number };
export type ProgressionFilters = {
  view: ProgressionView;
  metric: ProgressionMetric;
  period: ProgressionPeriod;
  competitions: string[];
};

export type ProgressionPoint = {
  match: ProgressionMatch;
  value: number | null;
  total: number | null;
  average: number | null;
};

const AVERAGE_WINDOW = 5;
const SEASON_FORMAT = /^\d{4}\/\d{2}$/;
const COMPETITION_LABELS: Record<string, string> = {
  'Champions Lg': 'Champions League',
  'Supercopa de Espana': 'Spanish Super Cup',
  'UEFA Euro Qualifying': 'EURO Qualifiers',
  'UEFA Euro': 'EURO',
  'Friendlies (M)': 'Friendlies',
  'UEFA Nations League': 'Nations League',
  WCQ: 'World Cup Qualifiers',
};

export function competitionLabel(value: string) {
  return COMPETITION_LABELS[competitionKey(value)] ?? value;
}

export function getProgressionOptions(rows: readonly MatchPeriodRow[]) {
  const seasons = new Set<string>();
  const years = new Set<number>();
  const competitions = new Set<string>();
  for (const row of rows) {
    if (row.season && SEASON_FORMAT.test(row.season)) seasons.add(row.season);
    if (row.year !== null && Number.isInteger(row.year)) years.add(row.year);
    if (row.competition) competitions.add(row.competition);
  }

  return {
    seasons: [...seasons].sort((a, b) => b.localeCompare(a)),
    years: [...years].sort((a, b) => b - a),
    competitions: [...competitions].sort((a, b) => competitionLabel(a).localeCompare(competitionLabel(b))),
  };
}

function isMetric(value: string | null): value is ProgressionMetric {
  return value !== null && Object.hasOwn(PROGRESSION_METRICS, value);
}

export function readProgressionFilters(
  params: Pick<URLSearchParams, 'get' | 'getAll'>,
  options: ReturnType<typeof getProgressionOptions>,
): ProgressionFilters {
  const view = params.get('view') === 'career' ? 'career' : 'form';
  const metric = params.get('metric');
  const season = params.get('season');
  const year = params.get('year');
  const [latestSeason] = options.seasons;

  let period: ProgressionPeriod = view === 'form' && latestSeason
    ? { kind: 'season', value: latestSeason }
    : { kind: 'all' };
  if (params.get('period') === 'all') period = { kind: 'all' };
  else if (season && SEASON_FORMAT.test(season)) period = { kind: 'season', value: season };
  else if (year && /^\d{4}$/.test(year)) period = { kind: 'year', value: Number(year) };

  const available = new Set(options.competitions);
  const competitions = [...new Set(params.getAll('comp').map(competitionKey))].filter((competition) => available.has(competition));
  return { view, metric: isMetric(metric) ? metric : 'ga', period, competitions };
}

export function selectProgressionMatches<T extends MatchPeriodRow>(
  rows: readonly T[],
  { period, competitions }: Pick<ProgressionFilters, 'period' | 'competitions'>,
) {
  const selected = new Set(competitions);
  return rows.filter((row) => {
    if (period.kind === 'season' && row.season !== period.value) return false;
    if (period.kind === 'year' && row.year !== period.value) return false;
    return !selected.size || (row.competition !== null && selected.has(row.competition));
  });
}

function matchValue(row: ProgressionMatch, metric: ProgressionMetric) {
  switch (metric) {
    case 'ga':
      return row.goals === null || row.assists === null ? null : row.goals + row.assists;
    case 'goals':
      return row.goals;
    case 'assists':
      return row.assists;
    case 'dribbles':
      return row.take_ons_successful;
  }
}

export function buildProgression(rows: readonly ProgressionMatch[], metric: ProgressionMetric) {
  const ordered = [...rows].sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
  const values = ordered.map((row) => matchValue(row, metric));
  let total = 0;
  let coverage = 0;
  const points = ordered.map((match, index): ProgressionPoint => {
    const value = values[index];
    if (value !== null) {
      total += value;
      coverage++;
    }

    const recent = values.slice(Math.max(0, index - AVERAGE_WINDOW + 1), index + 1);
    const complete = recent.length === AVERAGE_WINDOW && recent.every((entry) => entry !== null);
    return {
      match, value,
      total: value === null ? null : total,
      average: complete ? recent.reduce((sum, entry) => sum + entry, 0) / AVERAGE_WINDOW : null,
    };
  });

  return { points, total, coverage };
}

export function getMilestones(points: readonly ProgressionPoint[], metric: ProgressionMetric) {
  const targets = metric === 'dribbles'
    ? [50, 100, 250, 500, 750, 1000, 1500, 2000]
    : [10, 25, 50, 100, 150, 200, 250, 300];
  const crossed = new Map<number, number>();
  for (const target of targets) {
    const index = points.findIndex(({ total }) => total !== null && total >= target);
    if (index === -1) break;
    crossed.set(index, target);
  }
  return [...crossed].slice(-3).map(([index, value]) => ({ index, value }));
}
