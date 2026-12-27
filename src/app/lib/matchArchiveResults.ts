import { rankingSnapshots } from '../big-games/rankingSnapshots.ts';
import { rankForMatch, summarizeBigGameRatings } from './bigGames.ts';
import { archiveHref, getArchiveOptions, matchScope, positiveInteger, readArchiveFilters,
  validMatchId, type ArchiveFilters } from './matchArchive.ts';
import { getMatchOutcome, readMatchRating } from './matchSummary.ts';
import { extraLanguages } from './extraRoutes.ts';
import { teamName } from './footballNames.ts';
import { languageTag, type SiteLanguage } from './siteLanguages.ts';
import { normalizeOpponentName, opponentSearchNames } from './opponents.ts';
import { selectProgressionMatches } from './progression.ts';
import type { MatchLogRow } from './queries/getMatchLog';

const PAGE_SIZE = 20;
const unknownDate = { en: 'Date unavailable', es: 'Sin fecha', fr: 'Date inconnue', pt: 'Sem data', ca: 'Sense data' };
const searchLanguages: SiteLanguage[] = ['es', ...extraLanguages];

function counts(row: MatchLogRow) {
  const completed = row.take_ons_successful;
  const attempted = row.take_ons_attempted;
  return {
    goals: row.goals, assists: row.assists, minutes: row.minutes,
    dribbles: completed !== null && attempted !== null && completed <= attempted ? completed : null,
  };
}

function qualifies(row: MatchLogRow, advanced: ArchiveFilters['advanced']) {
  const { result, top, rating } = advanced;
  if (result && getMatchOutcome(row.result_outcome)?.code !== result) return false;
  if (rating && (readMatchRating(row.rating) ?? -1) < rating) return false;
  if (top && (rankForMatch(row, rankingSnapshots)?.rank ?? Infinity) > top) return false;
  const values = counts(row);
  for (const key of ['goals', 'assists', 'minutes', 'dribbles'] as const) {
    const min = advanced[key];
    if (min !== null && (values[key] ?? -1) < min) return false;
  }
  return true;
}

function totals(rows: MatchLogRow[]) {
  const items = rows.map(counts);
  function total(key: keyof ReturnType<typeof counts>) {
    let value = 0, reported = 0;
    for (const item of items) {
      const count = item[key];
      if (count !== null && Number.isInteger(count) && count >= 0) {
        value += count;
        reported++;
      }
    }
    return { value: reported ? value : null, reported };
  }
  const { average, count } = summarizeBigGameRatings(rows);
  return {
    goals: total('goals'), assists: total('assists'), minutes: total('minutes'),
    rating: { value: average, reported: count }, dribbles: total('dribbles'),
  };
}

export function getArchivePage(
  rows: readonly MatchLogRow[],
  { scope, search, period, competition, page, advanced }: ArchiveFilters,
  locale: SiteLanguage = 'en',
) {
  const query = normalizeOpponentName(search);
  const withScope = rows.filter(({ type, opponent }) => (scope === 'all' || type === scope)
    && (!query || (opponent !== null && (opponentSearchNames(opponent, type).some(name => name.includes(query))
      || searchLanguages.some(lang => normalizeOpponentName(teamName(opponent, lang)).includes(query))))));
  const filtered = selectProgressionMatches(withScope, { period, competitions: competition ? [competition] : [] })
    .filter(row => qualifies(row, advanced))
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
  return { page: currentPage, pageCount, total: filtered.length, totals: totals(filtered), offset, groups: [...groups.values()] };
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
