import { competitionKey } from './competitionKey.ts';
import { extraLanguages } from './extraRoutes.ts';
import { teamName } from './footballNames.ts';
import { languageTag, localizedPath, type SiteLanguage } from './siteLanguages.ts';
import { normalizeOpponentName, opponentSearchNames } from './opponents.ts';
import { getProgressionOptions, selectProgressionMatches, type ProgressionPeriod } from './progression.ts';
import type { MatchLogRow } from './queries/getMatchLog';

export type MatchScope = 'all' | NonNullable<MatchLogRow['type']>;
type SearchParams = Pick<URLSearchParams, 'get'>;
const PAGE_SIZE = 20;
const unknownDate = { en: 'Date unavailable', es: 'Sin fecha', fr: 'Date inconnue', pt: 'Sem data', ca: 'Sense data' };
const searchLanguages: SiteLanguage[] = ['es', ...extraLanguages];

export function positiveInteger(value: string | null) {
  if (!value || !/^\d+$/.test(value)) return null;
  const integer = Number(value);
  return Number.isSafeInteger(integer) && integer > 0 ? integer : null;
}

export function validMatchId(id: number) {
  return Number.isInteger(id) && id > 0 && id <= 2_147_483_647;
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

export type ArchiveFilters = ReturnType<typeof readArchiveFilters>;

export function archiveParams({ scope, search, period, competition, page }: ArchiveFilters) {
  const params = new URLSearchParams();
  if (scope !== 'all') params.set('team', scope.toLowerCase());
  if (period.kind !== 'all') params.set(period.kind, String(period.value));
  if (competition) params.set('competition', competition);
  if (search) params.set('q', search);
  if (page > 1) params.set('page', String(page));
  return params;
}

export function archiveHref(filters: ArchiveFilters, locale: SiteLanguage = 'en') {
  const params = archiveParams(filters);
  const base = localizedPath('/matches', locale) ?? '/matches';
  return params.size ? `${base}?${params}` : base;
}

export function getArchivePage(
  rows: readonly MatchLogRow[],
  { scope, search, period, competition, page }: ArchiveFilters,
  locale: SiteLanguage = 'en',
) {
  const query = normalizeOpponentName(search);
  const withScope = rows.filter(({ type, opponent }) => (scope === 'all' || type === scope)
    && (!query || (opponent !== null && (opponentSearchNames(opponent, type).some(name => name.includes(query))
      || searchLanguages.some(lang => normalizeOpponentName(teamName(opponent, lang)).includes(query))))));
  const filtered = selectProgressionMatches(withScope, { period, competitions: competition ? [competition] : [] })
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(pageCount, page);
  const offset = (currentPage - 1) * PAGE_SIZE;
  const groups = new Map<string, { label: string; matches: MatchLogRow[] }>();
  const month = new Intl.DateTimeFormat(languageTag[locale], { month: 'long', year: 'numeric', timeZone: 'UTC' });
  for (const match of filtered.slice(offset, offset + PAGE_SIZE)) {
    const key = match.date.slice(0, 7);
    const group = groups.get(key);
    if (group) group.matches.push(match);
    else {
      const date = new Date(match.date);
      const label = Number.isNaN(date.getTime()) ? unknownDate[locale] : month.format(date);
      groups.set(key, { label, matches: [match] });
    }
  }
  return { page: currentPage, pageCount, total: filtered.length, offset, groups: [...groups.values()] };
}

export function getArchiveView(
  rows: readonly MatchLogRow[],
  query: Record<string, string | string[] | undefined>,
  locale: SiteLanguage = 'en',
) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (typeof value === 'string') params.set(key, value);
  }
  if (query.page !== undefined && !positiveInteger(params.get('page'))) return null;

  const matches = rows.filter(({ id }) => validMatchId(id));
  const options = {
    all: getArchiveOptions(matches, 'all'),
    Club: getArchiveOptions(matches, 'Club'),
    International: getArchiveOptions(matches, 'International'),
  };
  const filters = readArchiveFilters(params, options[matchScope(params.get('team'))]);
  const archive = getArchivePage(matches, filters, locale);
  // A clamped page is useful for in-memory views, but must not publish copies of the last page.
  if (archive.page !== filters.page) return null;

  const filtered = archiveHref({ ...filters, page: 1 }) !== '/matches';
  const canonical = filtered ? '/matches' : archiveHref(filters);
  return { options, filters, archive, canonical, hasMatches: matches.length > 0 };
}

export type ArchiveView = NonNullable<ReturnType<typeof getArchiveView>>;
