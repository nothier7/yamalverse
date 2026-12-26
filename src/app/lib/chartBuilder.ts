import type { MatchLogRow } from './queries/getMatchLog';

export const chartMetrics = [
  { key: 'goals', label: 'Goals' },
  { key: 'assists', label: 'Assists' },
  { key: 'ga', label: 'Goals + assists' },
  { key: 'dribbles', label: 'Dribbles won' },
  { key: 'attempts', label: 'Dribbles tried' },
  { key: 'minutes', label: 'Minutes' },
] as const;

export const chartTeams = [
  { key: 'all', label: 'Club + country', type: null },
  { key: 'club', label: 'Barcelona', type: 'Club' },
  { key: 'international', label: 'Spain', type: 'International' },
] as const;

type Metric = typeof chartMetrics[number]['key'];
type ArchiveRow = Pick<MatchLogRow, 'id' | 'date' | 'type' | 'year' | 'season' | 'goals' | 'assists'
  | 'minutes' | 'take_ons_successful' | 'take_ons_attempted'>;
type Query = Record<string, string | string[] | undefined>;
export type ChartSelection = {
  metric: Metric;
  compare: Metric | 'none';
  team: typeof chartTeams[number]['key'];
  period: string;
  view: 'total' | 'form';
  style: 'line' | 'bar';
  through: string;
};

function count(n: number | null) {
  return n !== null && Number.isSafeInteger(n) && n >= 0 ? n : null;
}

export function chartArchive(rows: readonly ArchiveRow[]) {
  return rows.map(row => {
    const { id, date, type, year, season } = row;
    const attempts = count(row.take_ons_attempted);
    const dribbles = count(row.take_ons_successful);
    const valid = attempts !== null && dribbles !== null && attempts >= dribbles;
    return {
      id, date, type, year, season,
      goals: count(row.goals), assists: count(row.assists), minutes: count(row.minutes),
      attempts: valid ? attempts : null, dribbles: valid ? dribbles : null,
    };
  }).sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
}

type ChartRow = ReturnType<typeof chartArchive>[number];

export function chartPeriods(rows: readonly ChartRow[]) {
  const seasons = new Set<string>();
  const years = new Set<string>();
  for (const { year, season } of rows) {
    if (season && /^\d{4}\/\d{2}$/.test(season)) seasons.add(season);
    if (year && /^\d{4}$/.test(String(year))) years.add(String(year));
  }
  return [
    { key: 'last10', label: 'Last 10' }, { key: 'last20', label: 'Last 20' },
    { key: 'all', label: 'All time' },
    ...[...seasons].sort().reverse().map(key => ({ key, label: key })),
    ...[...years].sort().reverse().map(key => ({ key, label: key })),
  ];
}

export function readChart(query: Query, rows: readonly ChartRow[]): ChartSelection {
  const metric = chartMetrics.find(m => m.key === query.metric)?.key ?? 'goals';
  const comparison = query.compare ?? (query.metric === undefined ? 'assists' : 'none');
  const compare = chartMetrics.find(m => m.key === comparison && m.key !== metric)?.key ?? 'none';
  // Pin rolling windows to an archived appearance, never a supplied total or row offset.
  const through = rows.find(row => String(row.id) === query.through) ?? rows.at(-1);
  return {
    metric, compare,
    team: chartTeams.find(t => t.key === query.team)?.key ?? 'all',
    period: chartPeriods(rows).find(p => p.key === query.period)?.key ?? 'last20',
    view: query.view === 'form' ? 'form' : 'total',
    style: query.style === 'bar' ? 'bar' : 'line',
    through: through ? String(through.id) : '',
  };
}

export function chartQuery({ metric, compare, team, period, style, view, through }: ChartSelection) {
  return new URLSearchParams({ metric, compare, team, period, style, view, through });
}

function value(row: ChartRow, metric: Metric) {
  if (metric !== 'ga') return row[metric];
  return row.goals === null || row.assists === null ? null : row.goals + row.assists;
}

export function buildChart(rows: readonly ChartRow[], selection: ChartSelection) {
  const { metric, compare, period, through, view } = selection;
  const team = chartTeams.find(t => t.key === selection.team) ?? chartTeams[0];
  const end = rows.findIndex(row => String(row.id) === through);
  const scoped = rows.slice(0, end + 1).filter(row => !team.type || row.type === team.type);
  const matches = period === 'last10' ? scoped.slice(-10) : period === 'last20' ? scoped.slice(-20)
    : scoped.filter(row => period === 'all' || row.season === period || String(row.year) === period);
  const metrics: Metric[] = compare === 'none' ? [metric] : [metric, compare];
  const series = metrics.map(key => {
    let sum = 0;
    let coverage = 0;
    const values = matches.map(match => {
      const n = value(match, key);
      if (n === null) return null;
      sum += n;
      coverage++;
      return view === 'form' ? n : sum;
    });
    const label = chartMetrics.find(m => m.key === key)?.label ?? key;
    return { key, label, values, coverage, total: coverage ? sum : null };
  });
  return {
    team: team.label, series, matches, view, style: selection.style,
    period: chartPeriods(rows).find(p => p.key === period)?.label ?? period,
    partial: series.some(s => s.coverage < matches.length),
    hasData: series.some(s => s.coverage > 0),
    usesAssists: metrics.includes('assists') || metrics.includes('ga'),
  };
}

export type ChartData = ReturnType<typeof buildChart>;
