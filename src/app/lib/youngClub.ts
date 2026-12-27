import { birthday } from './careerRace.ts';
import { youngStars } from './youngStars.ts';
import type { MatchLogRow } from './queries/getMatchLog';
import type { StarClubPlayer } from './starClubArchive';

type Match = Pick<MatchLogRow, 'date' | 'team' | 'type' | 'goals' | 'competition'>;
export type ClubPlayer = Omit<StarClubPlayer, 'sources' | 'clubs'>;
export type ClubLineup = [ClubPlayer, ClubPlayer, ...ClubPlayer[]];
export type ClubSelection = { player: string; mode: 'age' | 'games'; at: number };
type Query = Record<string, string | string[] | undefined>;

const day = 86_400_000;
const colors = new Map([
  ['yamal', youngStars.yamal.color], ['mbappe', youngStars.mbappe.color],
  ['neymar', youngStars.neymar.color], ['vinicius', youngStars.vinicius.color],
  ['bellingham', '#c6a6ff'], ['haaland', '#ffac73'],
]);
const dates = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export function clubDate(date: string) {
  return dates.format(Date.parse(date));
}

export function clubLineup(rows: readonly Match[] | null, rivals: readonly ClubPlayer[]): ClubLineup | null {
  const [first, ...rest] = rivals;
  if (!rows || !first || rivals.some(player => !player.matches.length)) return null;
  const official = rows.filter(row => row.type === 'Club' && row.team === 'Barcelona'
    && row.competition?.trim() && !/\bfriendly\b|\bfriendlies\b/i.test(row.competition))
    .sort((a, b) => a.date.localeCompare(b.date));
  const matches: ClubPlayer['matches'] = [];
  for (const { date, goals } of official) {
    if (!Number.isFinite(Date.parse(date)) || matches.at(-1)?.[0] === date) return null;
    if (goals === null || !Number.isInteger(goals) || goals < 0) break;
    matches.push([date, goals]);
  }
  const through = matches.at(-1)?.[0];
  if (matches[0]?.[0] !== '2023-04-29' || !through) return null;
  const { born, name } = youngStars.yamal;
  return [{ id: 'yamal', name, born, matches, through }, first, ...rest];
}

function ageAt(born: string, date: string) {
  const year = Number(date.slice(0, 4)) - Number(date.slice(5) < born.slice(5));
  const days = (Date.parse(date) - Date.parse(year + born.slice(4))) / day;
  return { years: year - Number(born.slice(0, 4)), days };
}

// The slider uses Yamal's calendar; compare completed birthdays plus days, not raw lifetimes.
function sliderAge(at: number) {
  const born = youngStars.yamal.born;
  return ageAt(born, new Date(Date.parse(born) + at * day).toISOString().slice(0, 10));
}

function cutoffDate(born: string, at: number) {
  const { years, days } = sliderAge(at);
  const year = Number(born.slice(0, 4)) + years;
  const target = Date.parse(year + born.slice(4)) + days * day;
  const last = Date.parse((year + 1) + born.slice(4)) - day;
  return new Date(Math.min(target, last)).toISOString().slice(0, 10);
}

function selected(lineup: ClubLineup, player: string) {
  return lineup.filter(p => player === 'all' || p.id === 'yamal' || p.id === player);
}

export function clubLimits(lineup: ClubLineup, player: string) {
  const players = selected(lineup, player);
  const games = Math.min(...players.map(p => p.matches.length));
  const age = Math.min(...players.map(({ born, through }) => {
    const { years, days } = ageAt(born, through);
    return Math.min(birthday(years) + days, birthday(years + 1) - 1);
  }));
  return { games, age };
}

export function readClubSelection(query: Query, lineup: ClubLineup): ClubSelection {
  const player = lineup.find(p => p.id !== 'yamal' && p.id === query.player)?.id ?? 'all';
  const limits = clubLimits(lineup, player);
  if (typeof query.games === 'string' && /^[1-9]\d{0,3}$/.test(query.games)
    && query.age === undefined && query.days === undefined && Number(query.games) <= limits.games) {
    return { player, mode: 'games', at: Number(query.games) };
  }
  if (typeof query.age === 'string' && /^\d{2}$/.test(query.age) && query.games === undefined
    && (query.days === undefined || (typeof query.days === 'string' && /^\d{1,3}$/.test(query.days)))) {
    const years = Number(query.age);
    const at = birthday(years) + Number(query.days ?? 0);
    if (years >= 16 && at < birthday(years + 1) && at <= limits.age) return { player, mode: 'age', at };
  }
  return limits.age >= birthday(16)
    ? { player, mode: 'age', at: Math.min(birthday(18), limits.age) }
    : { player, mode: 'games', at: Math.min(25, limits.games) };
}

export function clubQuery({ player, mode, at }: ClubSelection) {
  if (mode === 'games') return new URLSearchParams({ player, games: String(at) });
  const { years, days } = sliderAge(at);
  const query = new URLSearchParams({ player, age: String(years) });
  if (days) query.set('days', String(days));
  return query;
}

export function clubPreview(params: URLSearchParams, lineup: ClubLineup) {
  const selection = readClubSelection(Object.fromEntries(params), lineup);
  const expected = clubQuery(selection);
  return expected.size === params.size && [...expected].every(([key, value]) => params.get(key) === value)
    ? selection : null;
}

export function clubCutoff(mode: ClubSelection['mode'], at: number) {
  if (mode === 'games') return at === 1 ? 'Debut' : 'First ' + at + ' games';
  const { years, days } = sliderAge(at);
  return days ? years + 'y ' + days + 'd' : 'Age ' + years;
}

export function clubReport(lineup: ClubLineup, selection: ClubSelection) {
  const { mode, at, player } = selection;
  const rows = selected(lineup, player).map(({ id, name, born, matches }) => {
    const date = mode === 'age' ? cutoffDate(born, at) : matches[at - 1][0];
    const games = mode === 'age' ? matches.filter(([played]) => played <= date).length : at;
    const total = matches.slice(0, games).reduce((sum, [, goals]) => sum + goals, 0);
    const { years, days } = ageAt(born, date);
    const context = mode === 'games' ? years + 'y ' + days + 'd'
      : games === 0 ? 'Before debut' : games + (games === 1 ? ' game' : ' games');
    return { id, name, color: colors.get(id) ?? '#ffffff', date, context, total };
  });
  const title = 'Club goals · ' + clubCutoff(mode, at);
  const summary = title + ' · ' + rows.map(row => row.name + ' ' + row.total).join(', ');
  const capacity = Math.max(5, Math.ceil(Math.max(...rows.map(row => row.total)) / 5) * 5);
  return { rows, title, summary, capacity };
}

export type ClubReport = ReturnType<typeof clubReport>;
