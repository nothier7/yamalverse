import archive from '../../../scripts/backfills/espn-fouls-drawn.json' with { type: 'json' };
import fixtures from '../../../scripts/backfills/espn-match-context.json' with { type: 'json' };
import duration from '../../../scripts/backfills/impact-duration.json' with { type: 'json' };
import type { PressureFilters } from './pressure';
import type { PerformanceRow } from './queries/getMatchLog';
import { readMatchScore } from './matchSummary.ts';

const zones = ['right', 'left', 'attacking', 'defensive', 'penalty'] as const;
type Zone = typeof zones[number];
type Point = { x: number; y: number };
type Fixture = Pick<PerformanceRow, 'id' | 'date' | 'team' | 'opponent' | 'type' | 'season' | 'year' | 'competition' | 'result_score' | 'fouls_drawn'>;
type Event = { zone: Zone; minute: string; player: string; position: Point | null };
const names: Record<string, string> = archive.players;
const games = new Map(fixtures.reports.map(row => [row.id, row]));
const reviews = new Map(archive.reports.map(row => [row.id, row]));
const cups = new Map(duration.regulationChecks.map(row => [row.id, row.url]));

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
  for (const line of review.events ?? review.laliga ?? []) {
    const [clock, area, who] = review.events ? [line[3], line[6], line[7]] : [line[2], line[3], line[4]];
    const zone = zones.find(key => key === area);
    const player = typeof who === 'number' ? names[who] : who;
    const minute = typeof clock === 'number' ? clock + '′' : clock?.replaceAll("'", '′').replace('′+', '+');
    if (!zone || !player || !minute) return null;
    const position = review.events ? foulPosition(format, zone, line[8], line[9]) : null;
    events.push({ zone, player, minute, position });
  }
  return events;
}

function verify(row: Fixture) {
  const { id, date, opponent } = row;
  const game = games.get(id);
  const review = reviews.get(id);
  const score = readMatchScore(row.result_score);
  if (!game || !review || !opponent || !score || id === archive.conflict.id ||
      game.team !== row.team || game.date !== date || game.opponent !== opponent ||
      game.score !== score.teamScore + '-' + score.opponentScore ||
      !game.url.endsWith('?event=' + review.match)) return null;
  const events = parseEvents(review);
  const source = review.events ? 'https://www.espn.com/soccer/commentary/_/gameId/' + review.match : cups.get(id);
  if (!events || events.length !== row.fouls_drawn || !source) return null;
  return { id, date, opponent, source, events };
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
