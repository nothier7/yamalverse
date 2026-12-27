import { matchScope, type MatchScope } from './matchArchive.ts';
import type { MatchLogRow } from './queries/getMatchLog';
import { shotReport, shotSource } from './shotMap.ts';
import { localizedPath, type SiteLanguage } from './siteLanguages.ts';

export const evolutionPath = '/shooting/evolution';

function periodKey(game: MatchLogRow, scope: MatchScope) {
  const year = Number(game.date.slice(0, 4));
  if (scope === 'International') return String(year);
  const start = year - Number(game.date.slice(5, 7) < '08');
  return start + '-' + String(start + 1).slice(-2);
}

function summarize(key: string, rows: MatchLogRow[]) {
  const { visible, summary, games, covered } = shotReport(rows, new URLSearchParams('provider=fotmob'));
  const attempts = visible.length;
  const distance = visible.reduce((sum, p) => sum + Math.hypot(105 - p.x, 34 - p.y), 0);
  const xg = visible.reduce((sum, p) => sum + p.xg, 0);
  return {
    key, points: visible, covered, ...summary,
    distance: attempts ? distance / attempts : null,
    xgPerShot: attempts ? xg / attempts : null,
    games: games.map(game => ({ game, shots: shotSource(game)?.shots?.length ?? null })),
  };
}

export type Period = ReturnType<typeof summarize>;
export function evolution(rows: readonly MatchLogRow[], query: URLSearchParams) {
  const scope = matchScope(query.get('team'));
  const periods = new Map<string, MatchLogRow[]>();
  for (const game of rows) {
    if (scope !== 'all' && game.type !== scope) continue;
    const key = periodKey(game, scope);
    const bucket = periods.get(key);
    if (bucket) bucket.push(game);
    else periods.set(key, [game]);
  }
  const options = [...periods.keys()].sort().reverse();
  const to = options.find(k => k === query.get('to')) ?? options[0];
  const from = options.find(k => k !== to && k === query.get('from')) ?? options.find(k => k !== to);
  if (!from || !to) return null;
  return {
    scope, options,
    from: summarize(from, periods.get(from) ?? []),
    to: summarize(to, periods.get(to) ?? []),
  };
}

export type Evolution = NonNullable<ReturnType<typeof evolution>>;
export function evolutionParams({ scope, from, to }: ReturnType<typeof selection>) {
  const q = new URLSearchParams();
  if (scope !== 'all') q.set('team', scope.toLowerCase());
  q.set('from', from);
  q.set('to', to);
  return q;
}

export function selection({ scope, from, to }: Evolution) {
  return { scope, from: from.key, to: to.key };
}

export function evolutionHref(locale: SiteLanguage, filters: ReturnType<typeof selection>) {
  return (localizedPath(evolutionPath, locale) ?? evolutionPath) + '?' + evolutionParams(filters);
}

export function evolutionImage(locale: SiteLanguage, report: Evolution, square = false) {
  const q = evolutionParams(selection(report));
  q.set('locale', locale);
  if (square) q.set('format', 'square');
  return evolutionPath + '/chart?' + q;
}

export function evolutionQuery(q: URLSearchParams) {
  const allowed = ['team', 'from', 'to', 'locale', 'format'];
  const valid = (value: string | null) => /^20\d\d(-\d\d)?$/.test(value ?? '');
  return q.toString().length <= 120
    && [...q.keys()].every(k => allowed.includes(k) && q.getAll(k).length === 1)
    && (!q.has('format') || q.get('format') === 'square')
    && (!q.has('team') || matchScope(q.get('team')) !== 'all')
    && valid(q.get('from')) && valid(q.get('to')) && q.get('from') !== q.get('to');
}
