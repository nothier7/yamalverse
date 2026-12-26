import { RANK_THRESHOLDS, rankForMatch, type RankThreshold, type RankingSnapshot } from './bigGames.ts';
import { matchScope, type MatchScope } from './matchArchive.ts';
import { getOpponentPeriods } from './opponents.ts';
import type { PerformanceRow } from './queries/getMatchLog';
import { localizedPath, type SiteLanguage } from './siteLanguages.ts';

export const metrics = ['key-passes', 'big-chances', 'crosses', 'assists'] as const;
export type Metric = (typeof metrics)[number];
export type PlayFilters = {
  scope: MatchScope;
  period: string | null;
  stat: Metric;
  top: RankThreshold;
  mode: 'per90' | 'total';
};
const fields = {
  'key-passes': 'key_passes', 'big-chances': 'big_chances_created',
  crosses: 'crosses_completed', assists: 'assists',
} satisfies Record<Metric, keyof PerformanceRow>;

export function metricLine(rows: readonly PerformanceRow[], stat: Metric) {
  let count = 0, total = 0, minutes = 0, ratedTotal = 0, ratedCount = 0;
  for (const row of rows) {
    const value = row[fields[stat]];
    if (value == null) continue;
    count++;
    total += value;
    if (row.minutes !== null && row.minutes > 0) {
      ratedCount++;
      ratedTotal += value;
      minutes += row.minutes;
    }
  }
  return {
    games: rows.length, count, minutes, ratedCount,
    total: count ? total : null, per90: minutes ? ratedTotal * 90 / minutes : null,
  };
}
export type MetricLine = ReturnType<typeof metricLine>;

export function playParams({ scope, stat, mode, period, top }: PlayFilters) {
  const params = new URLSearchParams();
  if (scope !== 'all') params.set('team', scope.toLowerCase());
  if (period) params.set('period', period);
  if (stat !== 'key-passes') params.set('stat', stat);
  if (top !== 10) params.set('top', String(top));
  if (mode !== 'per90') params.set('mode', mode);
  return params;
}

export function playPath(locale: SiteLanguage) {
  return localizedPath('/playmaking', locale) ?? '/playmaking';
}

export function playHref(locale: SiteLanguage, filters: PlayFilters) {
  const params = playParams(filters);
  return playPath(locale) + (params.size ? '?' + params : '');
}

export function chartHref(locale: SiteLanguage, filters: PlayFilters) {
  const params = new URLSearchParams({ locale });
  playParams(filters).forEach((value, key) => params.set(key, value));
  return '/playmaking/chart?' + params;
}

function periodsFor(rows: readonly PerformanceRow[]) {
  const { seasons, years } = getOpponentPeriods(rows, 'all');
  return [
    ...seasons.map(season => ({ scope: 'Club' as const, id: 'season:' + season, label: season })),
    ...years.map(year => ({ scope: 'International' as const, id: 'year:' + year, label: String(year) })),
  ];
}

function periodId(row: PerformanceRow) {
  if (row.type === 'Club' && row.season) return 'season:' + row.season;
  if (row.type === 'International' && row.year) return 'year:' + row.year;
  return null;
}

export function playmakingReport(rows: readonly PerformanceRow[], params: URLSearchParams, snapshots: readonly RankingSnapshot[]) {
  const periods = periodsFor(rows);
  const requested = matchScope(params.get('team'));
  const period = periods.find(p => p.id === params.get('period') && (requested === 'all' || p.scope === requested));
  const scope = period?.scope ?? requested;
  const stat = metrics.find(value => value === params.get('stat')) ?? 'key-passes';
  const top = RANK_THRESHOLDS.find(value => String(value) === params.get('top')) ?? 10;
  const filters: PlayFilters = {
    scope, period: period?.id ?? null, stat, top,
    mode: params.get('mode') === 'total' ? 'total' : 'per90',
  };
  const pool = scope === 'all' ? rows : rows.filter(row => row.type === scope);
  const selection = period ? pool.filter(row => periodId(row) === period.id) : pool;
  const series = periods.filter(p => scope === 'all' || p.scope === scope)
    .map(p => ({ ...p, line: metricLine(pool.filter(row => periodId(row) === p.id), stat) }));

  const ranked: PerformanceRow[] = [], remaining: PerformanceRow[] = [];
  for (const row of selection) {
    const evidence = rankForMatch(row, snapshots);
    if (evidence && evidence.rank <= top) ranked.push(row);
    else remaining.push(row);
  }
  const best = selection.flatMap(row => {
    const value = row[fields[stat]];
    return value !== null && value > 0 ? [{ row, value }] : [];
  }).sort((a, b) => b.value - a.value || b.row.date.localeCompare(a.row.date) || b.row.id - a.row.id).slice(0, 5);

  const crosses = selection.filter(row => row.crosses_completed !== null && row.crosses_attempted !== null);
  const attempts = crosses.reduce((sum, row) => sum + (row.crosses_attempted ?? 0), 0);
  const completed = crosses.reduce((sum, row) => sum + (row.crosses_completed ?? 0), 0);

  return {
    filters, series, best, period, games: selection.length,
    metrics: metrics.map(key => ({ key, line: metricLine(selection, key) })),
    line: metricLine(selection, stat),
    ranked: metricLine(ranked, stat), remaining: metricLine(remaining, stat),
    accuracy: crosses.length ? { completed, attempts, matches: crosses.length } : null,
  };
}
export type PlayReport = ReturnType<typeof playmakingReport>;
