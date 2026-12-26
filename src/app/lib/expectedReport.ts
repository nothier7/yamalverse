import { fotmobExpected } from './expectedStats.ts';
import { reportParams, reportScope, type ReportFilters } from './reportScope.ts';
import type { ShootingRow } from './queries/getMatchLog';
import { localizedPath, type SiteLanguage } from './siteLanguages.ts';

export const reportPath = '/shooting/xg-xa';
export const metrics = ['xg', 'npxg', 'xa'] as const;
export type Metric = typeof metrics[number];
export const metricName = { xg: 'xG', npxg: 'npxG', xa: 'xA' };
type Filters = ReportFilters & { stat: Metric };

export function expectedParams(filters: Filters) {
  const params = reportParams(filters);
  if (filters.stat !== 'xg') params.set('stat', filters.stat);
  return params;
}

export function expectedHref(locale: SiteLanguage, filters: Filters) {
  const path = localizedPath(reportPath, locale) ?? reportPath;
  const params = expectedParams(filters);
  return params.size ? path + '?' + params : path;
}

export function expectedImage(locale: SiteLanguage, filters: Filters) {
  const params = new URLSearchParams({ locale });
  expectedParams(filters).forEach((value, key) => params.set(key, value));
  return reportPath + '/chart?' + params;
}

function actual(row: ShootingRow, stat: Metric) {
  if (stat === 'xa') return row.assists;
  if (stat === 'xg') return row.goals;
  const { goals, penalty_goals: penalties } = row;
  return goals !== null && penalties !== null && Number.isInteger(penalties) && penalties >= 0 && penalties <= goals
    ? goals - penalties : null;
}

function sample(rows: readonly ShootingRow[], stat: Metric) {
  let count = 0, sum = 0;
  const points = rows.flatMap(row => {
    const observed = actual(row, stat);
    const estimate = fotmobExpected(row)?.[stat];
    if (estimate == null || observed == null || !Number.isInteger(observed) || observed < 0) return [];
    count += observed;
    sum += estimate;
    return [{ id: row.id, date: row.date, opponent: row.opponent, observed, estimate, count, sum }];
  });
  const totals = points.length ? { count, sum, difference: count - sum } : null;
  return { points, totals, games: rows.length };
}

export type Observation = ReturnType<typeof sample>['points'][number];

export function expectedReport(rows: readonly ShootingRow[], params: URLSearchParams) {
  const { games, filters, series, competitions } = reportScope(rows, params);
  const stat = metrics.find(key => key === params.get('stat')) ?? 'xg';
  const periods = series.map(({ rows, ...period }) => {
    const { points, totals } = sample(rows, stat);
    return { ...period, games: rows.length, covered: points.length, totals };
  });
  return { filters: { ...filters, stat }, series: periods, competitions, ...sample(games, stat) };
}
export type ExpectedReport = ReturnType<typeof expectedReport>;

// Both lines start before the first covered appearance and advance on exactly the same games.
export function comparisonPlot(points: readonly Pick<Observation, 'sum' | 'count'>[], width: number, height: number) {
  const last = points.at(-1);
  const max = Math.max(last?.count ?? 0, last?.sum ?? 0, 1);
  const step = max <= 4 ? 1 : max <= 12 ? 2 : max <= 30 ? 5 : max <= 60 ? 10 : 20;
  const top = Math.ceil(max / step) * step;
  const y = (value: number) => +(height * (1 - value / top)).toFixed(2);
  const x = (i: number) => +(width * (i + 1) / Math.max(1, points.length)).toFixed(2);
  const line = (key: 'sum' | 'count') => 'M0 ' + height + points.map((p, i) => 'L' + x(i) + ' ' + y(p[key])).join('');
  const ticks = Array.from({ length: top / step + 1 }, (_, n) => n * step);
  return { ticks, x, y, count: line('count'), sum: line('sum') };
}
