import { archiveCoverage } from './archiveCoverage.ts';
import { fotmobExpected } from './expectedStats.ts';
import { readMatchAdvancedStats } from './matchAdvancedStats.ts';
import { progressPair } from './passing.ts';
import type { DashboardRow } from './queries/getMatchLog';
import { reportParams, reportScope, type ReportFilters } from './reportScope.ts';
import { localizedPath, type SiteLanguage } from './siteLanguages.ts';

export function coverageHref(lang: SiteLanguage, filters: ReportFilters) {
  const params = reportParams(filters);
  const path = localizedPath('/coverage', lang) ?? '/coverage';
  return params.size ? path + '?' + params : path;
}

function recorded(row: DashboardRow) {
  const stats = archiveCoverage([row]);
  const evidence = readMatchAdvancedStats(row, row.advanced_stats_source_url);
  const advanced = evidence.kind === 'recorded' ? evidence.stats : null;
  const estimates = fotmobExpected(row);
  const archive = progressPair(row, 'archive');
  const pitch = progressPair(row, 'pitchapi');
  return {
    ...stats,
    duelPairs: Number(advanced?.duels_attempted != null),
    crossPairs: Number(advanced?.crosses_attempted != null),
    shots: Number(row.shots_total !== null && row.shots_on_target !== null),
    tackles: Number(row.tackles != null),
    interceptions: Number(row.interceptions != null),
    progression: Number(!!(archive || pitch)),
    archivePairs: Number(!!archive),
    pitchPairs: Number(!!pitch),
    fotmobXg: Number(estimates?.xg != null),
    fotmobNpxg: Number(estimates?.npxg != null),
    fotmobXa: Number(estimates?.xa != null),
  };
}

export const groups = {
  basics: ['scoring', 'rated', 'shots', 'dribbling', 'passing', 'touches', 'awards'],
  defense: ['ballRecoveries', 'tackles', 'interceptions', 'blocks'],
  creation: ['keyPasses', 'foulsDrawn', 'duelPairs', 'crossPairs', 'bigChances', 'penaltiesWon'],
  expected: ['fotmobXg', 'fotmobNpxg', 'fotmobXa', 'xg', 'npxg', 'xa'],
  movement: ['progression', 'archivePairs', 'pitchPairs'],
} as const satisfies Record<string, readonly (keyof ReturnType<typeof recorded>)[]>;

export type Group = keyof typeof groups;
export type Metric = (typeof groups)[Group][number];

export function coverageDashboard(rows: readonly DashboardRow[], params: URLSearchParams) {
  const { games, filters, series, competitions } = reportScope(rows, params);
  const entries = games.map(row => ({ row, values: recorded(row) })).reverse();
  const measures = new Map<Metric, { count: number; latest?: DashboardRow; gaps: DashboardRow[] }>();
  for (const key of Object.values(groups).flat()) {
    const seen = entries.filter(entry => entry.values[key]);
    const gaps = entries.filter(entry => !entry.values[key]).slice(0, 3).map(entry => entry.row);
    measures.set(key, { count: seen.length, latest: seen[0]?.row, gaps });
  }
  return {
    filters, competitions, series, total: games.length, latest: games.at(-1), measures,
    complete: [...measures.values()].filter(m => games.length && m.count === games.length).length,
  };
}
