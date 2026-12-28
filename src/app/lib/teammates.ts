import { pitchCompetitions } from './pitchMaps.ts';

export const teams = ['all', 'club', 'international'] as const;
type Team = typeof teams[number];
export const teammateCompetitions = {
  laliga: 'La Liga', ...pitchCompetitions, copa: 'Copa del Rey', supercup: 'Supercopa de Espana',
  worldcup: 'FIFA World Cup', friendly: 'Friendlies (M)',
};
type Competition = keyof typeof teammateCompetitions;
export function isTeammateCompetition(code: string): code is Competition {
  return Object.hasOwn(teammateCompetitions, code);
}
const codes = Object.keys(teammateCompetitions).filter(isTeammateCompetition);
export type Start = {
  id: number; date: string; match: number; opponent: string;
  teammates: number[]; team: Exclude<Team, 'all'>; period: string | null; competition: string;
  goals: number; assists: number; minutes: number | null; rating: number | null;
};
export type Lineups = { starts: Start[]; players: Record<number, string> };
export type Filters = { team: Team; period: string; competition: Competition | ''; partner: string };

export function teammateParams(filters: Filters) {
  const params = new URLSearchParams();
  if (filters.team !== 'all') params.set('team', filters.team);
  if (filters.period) params.set('period', filters.period);
  if (filters.competition) params.set('competition', filters.competition);
  if (filters.partner) params.set('partner', filters.partner);
  return params;
}

// Both modes use the same scope. Offer only combinations the verified
// lineups support, without ever mixing a club season and a Spain year.
export function teammateScope<T extends Pick<Start, 'team' | 'period' | 'competition'>>(rows: T[], params: URLSearchParams) {
  const team = teams.find(t => t === params.get('team')) ?? 'all';
  const pool = rows.filter(g => team === 'all' || team === g.team);
  const period = pool.find(g => g.period === params.get('period'))?.period ?? '';
  const dated = pool.filter(g => !period || g.period === period);
  const competitions = codes.filter(code => dated.some(g => g.competition === teammateCompetitions[code]));
  const competition: Filters['competition'] = competitions.find(code => code === params.get('competition')) ?? '';
  const accepts = (game: T) => !competition || game.competition === teammateCompetitions[competition];
  const periods = [...new Set(pool.flatMap(g => accepts(g) && g.period ? [g.period] : []))];
  return { scope: { team, period, competition }, periods, competitions, games: dated.filter(accepts) };
}

function totals(games: Start[]) {
  let goals = 0, assists = 0, minutes = 0, rating = 0, rated = 0;
  for (const game of games) {
    goals += game.goals;
    assists += game.assists;
    minutes += game.minutes ?? 0;
    if (game.rating !== null) {
      rating += game.rating;
      rated++;
    }
  }
  const timed = games.length > 0 && games.every(g => g.minutes !== null);
  return {
    count: games.length, goals, assists, minutes: timed ? minutes : null,
    rating: rated ? rating / rated : null, rated,
    per90: timed && minutes >= 90 ? 90 * (goals + assists) / minutes : null,
  };
}

export function teammateReport({ starts, players }: Lineups, params: URLSearchParams) {
  const { scope, periods, competitions, games } = teammateScope(starts, params);
  const counts = new Map<number, { id: number; name: string; club: number; international: number; count: number }>();
  for (const game of games) {
    for (const id of game.teammates) {
      const row = counts.get(id) ?? { id, name: players[id], club: 0, international: 0, count: 0 };
      row[game.team]++;
      row.count++;
      counts.set(id, row);
    }
  }
  const ranked = [...counts.values()].sort((a,b) => b.count - a.count || a.id - b.id);
  const requested = ranked.find(r => String(r.id) === params.get('partner'));
  const selected = requested ?? ranked.at(0);
  if (!selected) return null;
  const together = games.filter(g => g.teammates.includes(selected.id));
  const other = games.filter(g => !g.teammates.includes(selected.id));
  const filters = { ...scope, partner: requested ? String(requested.id) : '' };
  return { filters, periods, competitions, ranked, selected, together, other, count: games.length,
    withPlayer: totals(together), withoutPlayer: totals(other) };
}
export type TeammateReport = NonNullable<ReturnType<typeof teammateReport>>;
