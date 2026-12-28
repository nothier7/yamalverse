import archive from '../../../scripts/backfills/espn-fouls-drawn.json' with { type: 'json' };
import discipline from '../../../scripts/backfills/espn-foul-cards.json' with { type: 'json' };
import fixtures from '../../../scripts/backfills/espn-match-context.json' with { type: 'json' };
import duration from '../../../scripts/backfills/impact-duration.json' with { type: 'json' };
import type { PressureFilters } from './pressure';
import type { PerformanceRow } from './queries/getMatchLog';
import { readMatchScore } from './matchSummary.ts';
import { foulZones } from './foulMapSelection.ts';

const zones = foulZones.filter(value => value !== 'all');
type Zone = typeof zones[number];
type Point = { x: number; y: number };
type Fixture = Pick<PerformanceRow, 'id' | 'date' | 'team' | 'opponent' | 'type' | 'season' | 'year' | 'competition' | 'result_score' | 'fouls_drawn'>;
type Card = { minute: string } & (
  | { kind: 'yellow'; reason: 'foul' | null }
  | { kind: 'second-yellow'; reason: 'foul'; report: string }
  | { kind: 'red'; reason: 'violent conduct' | 'foul' | null; report: string; upgrade: boolean }
);
type Event = {
  zone: Zone; minute: string; player: string; position: Point | null; card: Card | null;
  uefaPlayer?: string;
};
const names: Record<string, string> = archive.players;
const uefaNames: Record<string, string> = discipline.uefaPlayers;
const games = new Map(fixtures.reports.map(row => [row.id, row]));
const reviews = new Map(archive.reports.map(row => [row.id, row]));
const cups = new Map(duration.regulationChecks.map(row => [row.id, row.url]));
const sequences = new Map(discipline.reports.map(row => [row.id, row.cards]));
const dismissals = new Map(discipline.dismissalReports.map(row => [row.card, row]));
const minuteText = (clock: string) => clock.replaceAll("'", '′').replace('′+', '+');

// An opponent can foul Yamal more than once. Join by winning play, never by
// player or clock alone. A missing link is not proof that no card was shown.
function cardAfter(id: number, play: unknown, player: unknown, period: unknown): Card | null {
  const link = sequences.get(id)?.find(c => c.foul === play && c.player === player && c.period === period);
  if (!link) return null;
  const { kind, reason } = link;
  const minute = minuteText(link.clock);
  if (kind === 'yellow' && (reason === 'foul' || reason === null)) return { kind, reason, minute };
  const report = dismissals.get(link.card);
  if (!report || report.id !== id || report.foul !== play || report.player !== player || report.kind !== kind) return null;
  if (kind === 'second yellow' && reason === 'foul') return { kind: 'second-yellow', reason, minute, report: report.url };
  if (kind === 'red' && (reason === 'violent conduct' || reason === 'foul' || reason === null)) {
    return { kind, reason, minute, report: report.url, upgrade: 'upgrade' in link };
  }
  return null;
}

// Coordinates are for the foul, not a shot. In the fractional feed each
// half faces its own goal: unfold the defensive half with a half-turn.
// The percentage feed uses the fouling team's full pitch. Display Yamal
// attacking right in both. Never guess a format from a point near (0,0).
export function foulPosition(format: 'half' | 'full', zone: Zone, x: unknown, y: unknown): Point | null {
  if (typeof x !== 'number' || typeof y !== 'number' || !(x > 0 && y > 0) ||
      x > (format === 'half' ? 1 : 100) || y > (format === 'half' ? 1 : 100)) return null;
  const own = zone === 'defensive';
  const across = format === 'full' ? y : (own ? 1 - y : y) * 100;
  const along = format === 'full' ? 100 - x : own ? x * 50 : 100 - x * 50;
  if (own ? along > 50 : along < 50) return null;
  if (zone === 'right' && across < 79 || zone === 'left' && across > 21 ||
      zone === 'penalty' && (along < 83 || across < 21 || across > 79)) return null;
  return { x: Math.round(along * 10) / 10, y: Math.round(across * 10) / 10 };
}

function parseEvents(review: typeof archive.reports[number]) {
  const events: Event[] = [];
  const format = review.id <= 306 ? 'half' : 'full';
  let lines = review.events ?? review.laliga ?? [];
  const { id, confirmed, disputed, incidents, logged } = archive.conflict;
  if (review.id === id) {
    // Only use the reviewed subset if the raw ESPN plays still match exactly.
    if (!review.events || lines.length !== incidents || incidents !== logged + 1) return null;
    const plays = new Set(lines.map(line => line[1]));
    if (plays.size !== incidents || !plays.delete(disputed) || confirmed.length !== logged ||
        !confirmed.every(play => plays.delete(play))) return null;
    lines = review.events.filter(line => typeof line[1] === 'number' && confirmed.includes(line[1]));
  }
  for (const line of lines) {
    const [clock, area, who] = review.events ? [line[3], line[6], line[7]] : [line[2], line[3], line[4]];
    const zone = zones.find(key => key === area);
    const player = typeof who === 'number' ? names[who] : who;
    const minute = typeof clock === 'number' ? clock + '′' : clock && minuteText(clock);
    if (!zone || !player || !minute) return null;
    const position = review.events ? foulPosition(format, zone, line[8], line[9]) : null;
    const conflict = discipline.attributionConflicts.find(c =>
      c.id === review.id && c.sequence === line[0] && c.espn === who);
    const card = review.events && !conflict ? cardAfter(review.id, line[1], who, line[2]) : null;
    events.push({ zone, player, minute, position, card, ...(conflict && { uefaPlayer: uefaNames[conflict.uefa] }) });
  }
  return events;
}

function verify(row: Fixture) {
  const { id, date, opponent } = row;
  const game = games.get(id);
  const review = reviews.get(id);
  const score = readMatchScore(row.result_score);
  if (!game || !review || !opponent || !score ||
      game.team !== row.team || game.date !== date || game.opponent !== opponent ||
      game.score !== score.teamScore + '-' + score.opponentScore ||
      !game.url.endsWith('?event=' + review.match)) return null;
  const events = parseEvents(review);
  const source = review.events ? 'https://www.espn.com/soccer/commentary/_/gameId/' + review.match : cups.get(id);
  if (!events || events.length !== row.fouls_drawn || !source) return null;
  const sources = [{ name: review.events ? 'ESPN' : 'LaLiga', url: source }];
  if (id === archive.conflict.id) sources.push({ name: 'LaLiga', url: archive.conflict.source });
  return { id, date, opponent, sources, events };
}

// The scatter's opponent and minimum-minute controls are not map filters.
// Match the top-level team, competition and season (or Spain calendar year).
export function foulMap(rows: readonly Fixture[], filters: Pick<PressureFilters, 'team' | 'period' | 'competition'>) {
  const { team, competition, period } = filters;
  const selection = rows.filter(row => row.type === team &&
    (competition === 'all' || row.competition === competition) &&
    (!period || period === (team === 'Club' ? 'season:' + row.season : 'year:' + row.year)));
  const unique = new Map<number, Fixture | null>();
  for (const row of selection) unique.set(row.id, unique.has(row.id) ? null : row);
  const matches = Array.from(unique.values()).flatMap(row => {
    const match = row && verify(row);
    return match ? [match] : [];
  });
  matches.sort((a,b) => a.date.localeCompare(b.date) || a.id - b.id);
  return { games: selection.length, verified: matches.length, matches: matches.filter(m => m.events.length) };
}

export type FoulMapData = ReturnType<typeof foulMap>;
