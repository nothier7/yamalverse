import { matchScope } from './matchArchive.ts';
import { buildOpponentRecords, getOpponentPeriods, normalizeOpponentName } from './opponents.ts';
import { localizedPath, type SiteLanguage } from './siteLanguages.ts';
import type { PerformanceRow } from './queries/getMatchLog';

export const minuteOptions = [1, 90, 180, 270, 450] as const;
type Threshold = typeof minuteOptions[number];
type Team = NonNullable<PerformanceRow['type']>;
export type PressureFilters = {
  team: Team;
  period: string | null;
  competition: string;
  min: Threshold;
  opponent: string | null;
};

export const pressurePath = (locale: SiteLanguage) => localizedPath('/fouls-drawn', locale) ?? '/fouls-drawn';

function defaultCompetition(team: Team) {
  return team === 'Club' ? 'La Liga' : 'all';
}

export function defaultMinimum({ period, competition, team }: Pick<PressureFilters, 'period' | 'competition' | 'team'>) {
  if (period || team === 'International') return 1;
  return competition === 'La Liga' || competition === 'all' ? 270 : 90;
}

export function pressureParams(filters: PressureFilters) {
  const params = new URLSearchParams();
  const { team, period, competition, min, opponent } = filters;
  if (team === 'International') params.set('team', 'international');
  if (period) params.set('period', period);
  if (competition !== defaultCompetition(team)) params.set('competition', competition);
  if (min !== defaultMinimum(filters)) params.set('min', String(min));
  if (opponent) params.set('opponent', opponent);
  return params;
}

export function pressureHref(locale: SiteLanguage, filters: PressureFilters) {
  const query = pressureParams(filters);
  return pressurePath(locale) + (query.size ? '?' + query : '');
}

export function pressureChart(locale: SiteLanguage, filters: PressureFilters) {
  const query = new URLSearchParams({ locale });
  pressureParams(filters).forEach((value, key) => query.set(key, value));
  return '/fouls-drawn/chart?' + query;
}

type Sample = Pick<PerformanceRow, 'minutes' | 'fouls_drawn' | 'take_ons_successful' | 'duels_won' | 'duels_attempted'>;

export function pressureStats(rows: readonly Sample[]) {
  let fouls = 0, dribbles = 0, minutes = 0, covered = 0;
  let wins = 0, duels = 0, duelGames = 0;
  for (const row of rows) {
    const { minutes: played, fouls_drawn: drawn, take_ons_successful: won, duels_won, duels_attempted } = row;
    if (played !== null && played > 0 && drawn !== null && won !== null) {
      minutes += played;
      fouls += drawn;
      dribbles += won;
      covered++;
    }
    if (duels_won !== null && duels_attempted !== null && duels_won <= duels_attempted) {
      wins += duels_won;
      duels += duels_attempted;
      duelGames++;
    }
  }
  return {
    games: rows.length, covered, minutes,
    fouls: covered ? fouls : null, dribbles: covered ? dribbles : null,
    fouls90: minutes ? fouls * 90 / minutes : null,
    dribbles90: minutes ? dribbles * 90 / minutes : null,
    duelGames, wins, duels, winRate: duels ? wins * 100 / duels : null,
  };
}

export type PressureStats = ReturnType<typeof pressureStats>;

function periodKey(row: PerformanceRow) {
  return row.type === 'Club' ? 'season:' + row.season : 'year:' + row.year;
}

export function pressureReport(rows: readonly PerformanceRow[], params: URLSearchParams) {
  const team = matchScope(params.get('team')) === 'International' ? 'International' : 'Club';
  const matches = rows.filter(row => row.type === team);
  const competitions = [...new Set(matches.flatMap(row => row.competition ? [row.competition] : []))].sort();
  const requested = params.get('competition');
  const competition = requested && (requested === 'all' || competitions.includes(requested))
    ? requested : defaultCompetition(team);
  const pool = competition === 'all' ? matches : matches.filter(row => row.competition === competition);
  const { seasons, years } = getOpponentPeriods(pool, team);
  const periods = team === 'Club'
    ? seasons.map(label => ({ value: 'season:' + label, label }))
    : years.map(year => ({ value: 'year:' + year, label: String(year) }));
  const period = periods.find(p => p.value === params.get('period'))?.value ?? null;
  const selection = period ? pool.filter(row => periodKey(row) === period) : pool;
  const min = minuteOptions.find(option => String(option) === params.get('min')) ??
    defaultMinimum({ team, competition, period });
  const byId = new Map(selection.map(row => [row.id, row]));
  const opponents = buildOpponentRecords(selection, team, 'all').flatMap(group => {
    const stats = pressureStats(group.matches.map(game => byId.get(game.id)).filter(row => row !== undefined));
    if (stats.minutes < min || stats.fouls90 === null || stats.dribbles90 === null) return [];
    return [{
      ...stats, x: stats.dribbles90, y: stats.fouls90, name: group.name,
      slug: normalizeOpponentName(group.name).replace(/[^a-z0-9]+/g, '-'),
      search: group.matches[0].opponent ?? group.name,
    }];
  }).sort((a, b) => b.y - a.y || b.minutes - a.minutes || a.name.localeCompare(b.name));
  const opponent = opponents.find(row => row.slug === params.get('opponent'))?.slug ?? null;
  const filters: PressureFilters = { team, competition, period, min, opponent };
  return {
    filters, competitions, opponents, totals: pressureStats(selection),
    series: periods.map(p => ({ ...p, stats: pressureStats(pool.filter(row => periodKey(row) === p.value)) })),
  };
}

export type PressureReport = ReturnType<typeof pressureReport>;
export type PressureOpponent = PressureReport['opponents'][number];
