import { competitionKey } from './competitionKey.ts';
import { localizedPath, type SiteLanguage } from './siteLanguages.ts';
import { getProgressionOptions, type ProgressionPeriod } from './progression.ts';
import type { MatchLogRow } from './queries/getMatchLog';

export type MatchScope = 'all' | NonNullable<MatchLogRow['type']>;
type SearchParams = Pick<URLSearchParams, 'get'>;
export const rankOptions = [10, 15, 20] as const;
export const outcomes = ['W', 'D', 'L'] as const;
export const minimums = {
  rating: [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10],
  minutes: [15, 30, 45, 60, 75, 90, 120],
  goals: [1, 2, 3, 4], assists: [1, 2, 3, 4], dribbles: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15],
};

function minimum(value: string | null, max: number) {
  const n = positiveInteger(value);
  return n && n <= max ? n : null;
}

function advancedFilters(params: SearchParams) {
  const rating = params.get('rating');
  return {
    result: outcomes.find(value => value === params.get('result')) ?? null,
    top: rankOptions.find(value => String(value) === params.get('top')) ?? null,
    rating: rating && /^(?:[3-9](?:\.\d)?|10(?:\.0)?)$/.test(rating) ? Number(rating) : null,
    minutes: minimum(params.get('minutes'), 120),
    goals: minimum(params.get('goals'), 20),
    assists: minimum(params.get('assists'), 20),
    dribbles: minimum(params.get('dribbles'), 60),
  };
}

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
    advanced: advancedFilters(params),
    page: positiveInteger(params.get('page')) ?? 1,
  };
}

export type ArchiveFilters = ReturnType<typeof readArchiveFilters>;

type ArchiveLink = Omit<ArchiveFilters, 'advanced'> & { advanced?: ArchiveFilters['advanced'] };

export function archiveParams({ scope, search, period, competition, page, advanced }: ArchiveLink) {
  const params = new URLSearchParams();
  if (scope !== 'all') params.set('team', scope.toLowerCase());
  if (period.kind !== 'all') params.set(period.kind, String(period.value));
  if (competition) params.set('competition', competition);
  if (search) params.set('q', search);
  if (advanced) {
    for (const [key, value] of Object.entries(advanced)) {
      if (value !== null) params.set(key, String(value));
    }
  }
  if (page > 1) params.set('page', String(page));
  return params;
}

export function archiveHref(filters: ArchiveLink, locale: SiteLanguage = 'en') {
  const params = archiveParams(filters);
  const base = localizedPath('/matches', locale) ?? '/matches';
  return params.size ? `${base}?${params}` : base;
}
