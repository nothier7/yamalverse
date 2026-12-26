import { matchScope, validMatchId, type MatchScope } from './matchArchive.ts';
import { readMatchRating } from './matchSummary.ts';
import type { MatchLogRow } from './queries/getMatchLog';
import { localizedPath, type SiteLanguage } from './siteLanguages.ts';

export type CalendarRow = Pick<MatchLogRow, 'id' | 'date' | 'team' | 'opponent' | 'type' | 'competition'
  | 'rating' | 'goals' | 'assists' | 'minutes' | 'result_score'>;
export type CalendarQuery = Record<string, string | string[] | undefined>;
export type CalendarStat = 'rating' | 'ga' | 'minutes';
export type CalendarFilters = { year: number; scope: MatchScope; stat: CalendarStat };

function count(value: number | null) {
  return value !== null && Number.isInteger(value) && value >= 0 ? value : null;
}

function fixture(row: CalendarRow) {
  const { id, date, team, opponent, competition, result_score } = row;
  const goals = count(row.goals);
  const assists = count(row.assists);
  return {
    id, date, team, opponent, competition, result_score, goals, assists,
    rating: readMatchRating(row.rating), minutes: count(row.minutes),
    ga: goals !== null && assists !== null ? goals + assists : null,
  };
}

export type CalendarMatch = ReturnType<typeof fixture>;

export function calendarReport(rows: readonly CalendarRow[], query: CalendarQuery) {
  // The match date is a civil date. Reject impossible dates that JS normalizes into the next month.
  const valid = rows.filter(({ id, date }) => validMatchId(id) && /^[1-9]\d{3}-\d{2}-\d{2}$/.test(date)
    && Number.isFinite(Date.parse(date)) && new Date(date).toISOString().startsWith(date));
  const years = [...new Set(valid.map(row => Number(row.date.slice(0, 4))))].sort((a, b) => b - a);
  if (!years.length) return null;
  const scope = matchScope(typeof query.team === 'string' ? query.team : null);
  const year = years.find(y => String(y) === query.year) ?? years[0];
  const stat = query.stat === 'ga' || query.stat === 'minutes' ? query.stat : 'rating';
  const filters: CalendarFilters = { scope, year, stat };
  const matches = valid.filter(row => row.date.startsWith(year + '-') && (scope === 'all' || row.type === scope))
    .sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id).map(fixture);
  const values = matches.map(match => match[stat]).filter(value => value !== null);
  const sum = values.reduce((total, value) => total + value, 0);
  const result = values.length === 0 ? null : stat === 'rating' ? sum / values.length : sum;
  return { years, filters, matches, measured: values.length, result };
}

export function calendarHref(lang: SiteLanguage, { year, scope, stat }: CalendarFilters) {
  const params = new URLSearchParams({ year: String(year) });
  if (scope !== 'all') params.set('team', scope.toLowerCase());
  if (stat !== 'rating') params.set('stat', stat);
  return (localizedPath('/calendar', lang) ?? '/calendar') + '?' + params;
}

export function calendarMonths(year: number, matches: readonly CalendarMatch[]) {
  const dates = new Map<string, CalendarMatch[]>();
  for (const match of matches) {
    const group = dates.get(match.date);
    if (group) group.push(match);
    else dates.set(match.date, [match]);
  }
  return Array.from({ length: 12 }, (_, month) => {
    const first = new Date(Date.UTC(year, month, 1));
    const offset = (first.getUTCDay() + 6) % 7; // Monday first.
    const length = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const days = Array.from({ length }, (_, i) => {
      const day = i + 1;
      const date = first.toISOString().slice(0, 8) + String(day).padStart(2, '0');
      return { day, games: dates.get(date) ?? [] };
    });
    return { first, offset, days, count: days.reduce((total, day) => total + day.games.length, 0) };
  });
}

export const calendarScale = {
  rating: [7, 8, 9],
  ga: [1, 2, 3],
  minutes: [30, 60, 90],
};

export function calendarLevel(stat: CalendarStat, value: number | null) {
  if (value === null) return 'missing';
  const [low, middle, high] = calendarScale[stat];
  return value < low ? 0 : value < middle ? 1 : value < high ? 2 : 3;
}
