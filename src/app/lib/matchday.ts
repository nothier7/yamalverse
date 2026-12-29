export const teams = { Barcelona: '83', Spain: '164' };
type Team = keyof typeof teams;
export type Fixture = {
  id: string;
  team: Team;
  home: string;
  away: string;
  competition: string;
  kickoff: string;
  timed: boolean;
};

const competitions = new Map([
  ['esp.1', 'La Liga'], ['esp.copa_del_rey', 'Copa del Rey'], ['esp.super_cup', 'Supercopa de Espana'],
  ['uefa.champions', 'Champions Lg'], ['uefa.nations', 'UEFA Nations League'], ['uefa.euroq', 'UEFA Euro Qualifying'],
  ['fifa.friendly', 'Friendlies (M)'], ['fifa.worldq.uefa', 'WCQ'], ['fifa.world', 'FIFA World Cup'], ['uefa.euro', 'UEFA Euro'],
]);

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function list(value: unknown) {
  return Array.isArray(value) ? value.filter(object) : [];
}

function validId(id: unknown): id is string {
  return typeof id === 'string' && /^\d+$/.test(id);
}

export function validEventId(id: unknown): id is string {
  return typeof id === 'string' && /^[1-9]\d{0,9}$/.test(id);
}

function validKickoff(date: string) {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?Z$/.test(date)) return false;
  const ms = Date.parse(date);
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 16) === date.slice(0, 16);
}

type EventData = Record<string, unknown>;
type Result = {
  kind: 'final'; fixture: Fixture; teamScore: number; opponentScore: number;
  participation: 'starting' | 'substitute' | 'unused' | 'absent' | 'unknown';
};
export type FixtureEvent = Result | { kind: 'pending'; fixture: Fixture } |
  { kind: 'upcoming'; fixture: Fixture; selection: Selection };

function parseEvent(event: EventData, team: Team, summary: boolean) {
  const games = list(event.competitions).filter(g => g.id === event.id);
  const [game] = games;
  if (games.length !== 1 || !game || !validEventId(game.id) || typeof game.date !== 'string' ||
      !validKickoff(game.date) || !object(game.status) || !object(game.status.type)) return null;
  const sides = list(game.competitors);
  const home = sides.find(s => s.homeAway === 'home');
  const away = sides.find(s => s.homeAway === 'away');
  if (sides.length !== 2 || !home || !away || !object(home.team) || !object(away.team) ||
      !validId(home.team.id) || !validId(away.team.id) || home.team.id === away.team.id ||
      (home.team.id !== teams[team] && away.team.id !== teams[team])) return null;
  const atHome = home.team.id === teams[team];
  const opponent = atHome ? away.team.displayName : home.team.displayName;
  if (typeof opponent !== 'string' || !opponent.trim() || opponent.trim() === team || !object(event.league) ||
      typeof event.league.slug !== 'string' || typeof event.league.name !== 'string') return null;
  const fixture: Fixture = {
    id: game.id, team, home: atHome ? team : opponent.trim(), away: atHome ? opponent.trim() : team,
    competition: competitions.get(event.league.slug) ?? event.league.name, kickoff: game.date,
    timed: summary ? event.timeValid === true && game.timeValid !== false : game.timeValid === true && event.timeValid !== false,
  };
  return { fixture, status: game.status.type, own: atHome ? home.score : away.score, other: atHome ? away.score : home.score };
}

export function parseSchedule(data: unknown, team: Team, now: number): Fixture[] | null {
  if (!object(data) || !object(data.team) || data.team.id !== teams[team] || !Array.isArray(data.events)) return null;
  const fixtures: Fixture[] = [];
  for (const event of list(data.events)) {
    const parsed = parseEvent(event, team, false);
    if (parsed && parsed.status.name === 'STATUS_SCHEDULED' && parsed.status.completed !== true &&
        Date.parse(parsed.fixture.kickoff) > now) fixtures.push(parsed.fixture);
  }
  return fixtures.sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff));
}

// The fixture feed can lose a game at kickoff. Check the results feed as
// well, but leave confirmation of the score and lineup to the event summary.
export function recentFixture(data: unknown, team: Team, now: number) {
  if (!object(data) || !object(data.team) || data.team.id !== teams[team]) return;
  return list(data.events).flatMap(event => {
    const game = parseEvent(event, team, false);
    if (!game || !game.fixture.timed) return [];
    const elapsed = now - Date.parse(game.fixture.kickoff);
    if (elapsed < 0 || elapsed >= 86400000) return [];
    const { state, name } = game.status;
    if (state !== 'in' && state !== 'post' && name !== 'STATUS_SCHEDULED') return [];
    return [game.fixture];
  }).sort((a, b) => Date.parse(b.kickoff) - Date.parse(a.kickoff)).at(0);
}

// The schedule rolls over at kickoff. Look up the original event ID, never the next opponent.
export function parseEventSummary(data: unknown, id: string, now: number): FixtureEvent | null {
  if (!object(data) || !object(data.header) || data.header.id !== id) return null;
  const game = parseEvent(data.header, 'Barcelona', true) ?? parseEvent(data.header, 'Spain', true);
  if (!game) return null;
  const { fixture, status, own, other } = game;
  if (status.name === 'STATUS_SCHEDULED' && status.completed !== true) {
    return Date.parse(fixture.kickoff) > now
      ? { kind: 'upcoming', fixture, selection: readLineup(data, fixture) }
      : { kind: 'pending', fixture };
  }
  if (Date.parse(fixture.kickoff) > now) return null;
  if (status.state === 'in') return { kind: 'pending', fixture };
  if (status.state !== 'post' || status.completed !== true || typeof status.name !== 'string' ||
      !/^STATUS_(?:FULL_TIME|FINAL(?:_AET|_PEN)?)$/.test(status.name) || typeof own !== 'string' ||
      typeof other !== 'string' || !/^\d{1,2}$/.test(own) || !/^\d{1,2}$/.test(other)) return null;
  const role = readRoster(data, fixture);
  return { kind: 'final', fixture, teamScore: Number(own), opponentScore: Number(other),
    participation: role === 'listed' ? 'unknown' : role };
}

export type Selection = 'starting' | 'bench' | 'absent' | 'unknown';

export function readLineup(data: unknown, fixture: Fixture): Selection {
  const role = readRoster(data, fixture);
  return role === 'substitute' || role === 'unused' || role === 'listed' ? 'bench' : role;
}

function readRoster(data: unknown, fixture: Fixture): Result['participation'] | 'listed' {
  if (!object(data) || !object(data.header) || data.header.id !== fixture.id) return 'unknown';
  const event = list(data.header.competitions).find(e => e.id === fixture.id);
  if (!event || event.date !== fixture.kickoff) return 'unknown';
  const side = list(data.rosters).find(r => object(r.team) && r.team.id === teams[fixture.team]);
  if (!Array.isArray(side?.roster) || !side.roster.every(object)) return 'unknown';
  const players = side.roster;
  if (players.filter(p => p.starter === true).length !== 11 ||
      players.some(p => typeof p.starter !== 'boolean' || !object(p.athlete) || !validId(p.athlete.id))) return 'unknown';
  const ids = players.map(p => object(p.athlete) ? p.athlete.id : null);
  if (new Set(ids).size !== players.length) return 'unknown';
  const yamal = players[ids.indexOf('362150')];
  if (yamal?.starter) return 'starting';
  if (yamal) return yamal.subbedIn === true ? 'substitute' : yamal.subbedIn === false ? 'unused' : 'listed';
  return players.length >= 18 ? 'absent' : 'unknown';
}

export const update = {
  date: '2026-12-29', fixture: '401882754',
  url: 'https://www.fcbarcelona.com/en/news/4629014/more-than-a-training-session-at-estadi-johan-cruyff',
};

export function availability(fixture: Fixture, selection: Selection, lastPlayed: string | undefined, now: number) {
  if (selection !== 'unknown') return selection;
  return fixture.id === update.fixture && now >= Date.parse(update.date)
    && now < Math.min(Date.parse(fixture.kickoff), Date.parse(derby.kickoff))
    && lastPlayed && lastPlayed < update.date ? 'update' : 'unknown';
}

export const derby: Fixture = {
  id: update.fixture, team: 'Barcelona', home: 'Espanyol', away: 'Barcelona', competition: 'La Liga',
  kickoff: '2027-01-02T20:00Z', timed: true,
};

export function nextGames(club: Fixture[] | null, country: Fixture[] | null, now: number) {
  const fallback = club === null && now < Date.parse(derby.kickoff) ? [derby] : [];
  return [...(club ?? fallback), ...(country ?? [])].sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff));
}
