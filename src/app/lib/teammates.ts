export const teams = ['all', 'club', 'international'] as const;
type Team = typeof teams[number];
export type Start = {
  id: number; date: string; match: number; opponent: string;
  teammates: number[]; team: Exclude<Team, 'all'>; period: string | null;
  goals: number; assists: number; minutes: number | null; rating: number | null;
};
export type Lineups = { starts: Start[]; players: Record<number, string> };
export type Filters = { team: Team; period: string; partner: string };

export function teammateParams(filters: Filters) {
  const params = new URLSearchParams();
  if (filters.team !== 'all') params.set('team', filters.team);
  if (filters.period) params.set('period', filters.period);
  if (filters.partner) params.set('partner', filters.partner);
  return params;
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
  const team = teams.find(t => t === params.get('team')) ?? 'all';
  const pool = starts.filter(g => team === 'all' || team === g.team);
  const periods = [...new Set(pool.flatMap(g => g.period ? [g.period] : []))];
  const period = periods.find(p => p === params.get('period')) ?? '';
  const games = pool.filter(g => !period || period === g.period);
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
  const filters = { team, period, partner: requested ? String(requested.id) : '' };
  return { filters, periods, ranked, selected, together, other, count: games.length,
    withPlayer: totals(together), withoutPlayer: totals(other) };
}
export type TeammateReport = NonNullable<ReturnType<typeof teammateReport>>;
