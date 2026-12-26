import { presentBlocks } from './matchConfidence.ts';
import type { DefenseRow } from './queries/getMatchLog';
import { reportParams, reportScope, type ReportFilters } from './reportScope.ts';
import { localizedPath, type SiteLanguage } from './siteLanguages.ts';

export const metrics = ['ball_recoveries', 'tackles', 'interceptions', 'blocks'] as const;
export type Metric = typeof metrics[number];
type Filters = ReportFilters & { stat: Metric; mode: 'total' | 'per90' };
export type DefenseReport = ReturnType<typeof defenseReport>;

export function defenseParams(filters: Filters) {
  const query = reportParams(filters);
  if (filters.stat !== 'ball_recoveries') query.set('stat', filters.stat);
  if (filters.mode !== 'total') query.set('mode', filters.mode);
  return query;
}

export function defenseHref(locale: SiteLanguage, filters: Filters) {
  const query = defenseParams(filters);
  return localizedPath('/defense', locale)! + (query.size ? '?' + query : '');
}

export function defenseImage(locale: SiteLanguage, filters: Filters) {
  const query = new URLSearchParams({ locale });
  defenseParams(filters).forEach((value, key) => query.set(key, value));
  return '/defense/chart?' + query;
}

function count(row: DefenseRow, key: Metric) {
  const n = key === 'blocks' ? presentBlocks(row) : row[key];
  return n != null && Number.isSafeInteger(n) && n >= 0 ? n : null;
}

function summarize(rows: readonly DefenseRow[], key: Metric) {
  let total = 0, games = 0, minutes = 0, timed = 0;
  for (const row of rows) {
    const n = count(row, key);
    if (n === null) continue;
    games++;
    total += n;
    if (row.minutes && row.minutes > 0) {
      minutes += row.minutes;
      timed += n;
    }
  }
  return { key, total: games ? total : null, games, minutes, per90: minutes ? timed * 90 / minutes : null };
}

export function defenseReport(rows: readonly DefenseRow[], params: URLSearchParams) {
  const selection = reportScope(rows, params);
  const stat = metrics.find(key => key === params.get('stat')) ?? 'ball_recoveries';
  const filters: Filters = { ...selection.filters, stat, mode: params.get('mode') === 'per90' ? 'per90' : 'total' };
  const { games, series, competitions } = selection;
  const overview = metrics.map(key => summarize(games, key));
  const summary = overview.find(item => item.key === stat)!;
  const periods = series.map(({ rows: segment, ...period }) => ({
    ...period, summary: summarize(segment, stat), appearances: segment.length,
  }));
  const matches = games.flatMap(row => {
    const value = count(row, stat);
    return value === null ? [] : [{ row, value }];
  });
  const best = matches.toSorted((a, b) => b.value - a.value || b.row.date.localeCompare(a.row.date)).slice(0, 5);
  return { filters, competitions, series: periods, appearances: games.length, summary, overview, best,
    recent: games.slice(-10).map(row => ({ row, value: count(row, stat) })) };
}
