import { competitionKey } from './competitionKey.ts';
import { normalizeOpponentName, opponentSearchNames } from './opponents.ts';
import { getProgressionOptions, selectProgressionMatches, type ProgressionPeriod } from './progression.ts';
import type { MatchLogRow } from './queries/getMatchLog';

export type MatchScope = 'all' | NonNullable<MatchLogRow['type']>;
type SearchParams = Pick<URLSearchParams, 'get'>;
const PAGE_SIZE = 20;
const MONTH = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric', timeZone: 'UTC' });

export function positiveInteger(value: string | null) {
  if (!value || !/^\d+$/.test(value)) return null;
  const integer = Number(value);
  return Number.isSafeInteger(integer) && integer > 0 ? integer : null;
}

export function matchScope(value: string | null): MatchScope {
  return value === 'club' ? 'Club' : value === 'international' ? 'International' : 'all';
}

export function getArchiveOptions(
  rows: readonly Pick<MatchLogRow, 'type' | 'season' | 'year' | 'competition'>[],
  scope: MatchScope,
) {
  return getProgressionOptions(scope === 'all' ? rows : rows.filter(({ type }) => type === scope));
}

export function readArchiveFilters(params: SearchParams, options: ReturnType<typeof getArchiveOptions>) {
  const season = params.get('season');
  const year = positiveInteger(params.get('year'));
  const competition = competitionKey(params.get('competition') ?? '');
  const period: ProgressionPeriod = season && options.seasons.includes(season)
    ? { kind: 'season', value: season }
    : year && options.years.includes(year)
      ? { kind: 'year', value: year }
      : { kind: 'all' };
  return {
    scope: matchScope(params.get('team')),
    search: params.get('q')?.slice(0, 80) ?? '',
    period,
    competition: competition && options.competitions.includes(competition) ? competition : '',
    page: positiveInteger(params.get('page')) ?? 1,
  };
}

export function getArchivePage(
  rows: readonly MatchLogRow[],
  { scope, search, period, competition, page }: ReturnType<typeof readArchiveFilters>,
) {
  const query = normalizeOpponentName(search);
  const withScope = rows.filter(({ type, opponent }) => (scope === 'all' || type === scope)
    && (!query || (opponent !== null && opponentSearchNames(opponent, type).some((name) => name.includes(query)))));
  const filtered = selectProgressionMatches(withScope, { period, competitions: competition ? [competition] : [] })
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(pageCount, page);
  const offset = (currentPage - 1) * PAGE_SIZE;
  const groups = new Map<string, { label: string; matches: MatchLogRow[] }>();
  for (const match of filtered.slice(offset, offset + PAGE_SIZE)) {
    const key = match.date.slice(0, 7);
    const group = groups.get(key);
    if (group) group.matches.push(match);
    else {
      const date = new Date(match.date);
      const label = Number.isNaN(date.getTime()) ? 'Date unavailable' : MONTH.format(date);
      groups.set(key, { label, matches: [match] });
    }
  }
  return { page: currentPage, pageCount, total: filtered.length, offset, groups: [...groups.values()] };
}
