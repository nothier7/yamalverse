import { teammateParams, teams, type Filters, type Lineups, type Start } from './teammates.ts';

// Compact server-produced tuples keep the raw provider reports off the client.
export type Overlap = [id: number, from: number, to: number, goals: number, assists: number];
export type PitchGame = Omit<Start, 'rating' | 'minutes' | 'teammates'> & {
  minutes: number; end: number; overlaps: Overlap[];
};
type Split = Pick<PitchGame, 'minutes' | 'goals' | 'assists'>;

export function partnershipParams(filters: Filters, mode: 'starts' | 'pitch') {
  const q = new URLSearchParams();
  if (mode === 'pitch') q.set('view', 'pitch');
  for (const [key, value] of teammateParams(filters)) q.set(key, value);
  return q;
}

function total(rows: Split[]) {
  let minutes = 0, goals = 0, assists = 0, count = 0;
  for (const row of rows) {
    minutes += row.minutes;
    goals += row.goals;
    assists += row.assists;
    if (row.minutes || row.goals || row.assists) count++;
  }
  return { minutes, goals, assists, count, per90: minutes >= 90 ? 90 * (goals + assists) / minutes : null };
}

export function partnershipReport({ pitch, players }: { pitch: PitchGame[]; players: Lineups['players'] }, params: URLSearchParams) {
  const team = teams.find(t => t === params.get('team')) ?? 'all';
  const pool = pitch.filter(g => team === 'all' || g.team === team);
  const periods = [...new Set(pool.flatMap(g => g.period ? [g.period] : []))];
  const period = periods.find(p => p === params.get('period')) ?? '';
  const games = pool.filter(g => !period || period === g.period);
  const counts = new Map<number, { id: number; name: string; club: number; international: number; count: number }>();
  for (const game of games) {
    for (const [id, from, to] of game.overlaps) {
      const row = counts.get(id) ?? { id, name: players[id], club: 0, international: 0, count: 0 };
      row[game.team] += to - from;
      row.count += to - from;
      counts.set(id, row);
    }
  }
  const ranked = [...counts.values()].sort((a,b) => b.count - a.count || a.id - b.id);
  const requested = ranked.find(r => String(r.id) === params.get('partner'));
  const selected = requested ?? ranked.at(0);
  if (!selected) return null;
  const together = [];
  const other: Split[] = [];
  for (const game of games) {
    const span = game.overlaps.find(([player]) => player === selected.id);
    if (!span) {
      other.push(game);
      continue;
    }
    const [, from, to, goals, assists] = span;
    const minutes = to - from;
    together.push({ ...game, from, to, minutes, goals, assists });
    other.push({ minutes: game.minutes - minutes, goals: game.goals - goals, assists: game.assists - assists });
  }
  const filters = { team, period, partner: requested ? String(requested.id) : '' };
  const withPlayer = total(together), withoutPlayer = total(other);
  return { filters, periods, ranked, selected, together, withPlayer, withoutPlayer,
    count: withPlayer.minutes + withoutPlayer.minutes, games: games.length };
}

export type PartnershipReport = NonNullable<ReturnType<typeof partnershipReport>>;
