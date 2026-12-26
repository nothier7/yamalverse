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

function validKickoff(date: string, now: number) {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?Z$/.test(date)) return false;
  const ms = Date.parse(date);
  return ms > now && new Date(ms).toISOString().slice(0, 16) === date.slice(0, 16);
}

export function parseSchedule(data: unknown, team: Team, now: number): Fixture[] | null {
  if (!object(data) || !object(data.team) || data.team.id !== teams[team] || !Array.isArray(data.events)) return null;
  const fixtures: Fixture[] = [];
  for (const event of list(data.events)) {
    const game = list(event.competitions).find(g => g.id === event.id);
    if (!game || !validId(game.id) || typeof game.date !== 'string' ||
        !validKickoff(game.date, now) || !object(game.status) ||
        !object(game.status.type) || game.status.type.name !== 'STATUS_SCHEDULED') continue;
    const sides = list(game.competitors);
    const home = sides.find(s => s.homeAway === 'home')?.team;
    const away = sides.find(s => s.homeAway === 'away')?.team;
    if (!object(home) || !object(away) || !validId(home.id) || !validId(away.id) || home.id === away.id || (home.id !== teams[team] && away.id !== teams[team])) continue;
    const opponent = home.id === teams[team] ? away.displayName : home.displayName;
    if (typeof opponent !== 'string' || !opponent.trim() || !object(event.league) ||
        typeof event.league.slug !== 'string' || typeof event.league.name !== 'string') continue;
    fixtures.push({
      id: game.id, team, home: home.id === teams[team] ? team : opponent, away: away.id === teams[team] ? team : opponent,
      competition: competitions.get(event.league.slug) ?? event.league.name,
      kickoff: game.date, timed: game.timeValid === true && event.timeValid !== false,
    });
  }
  return fixtures.sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff));
}

export type Selection = 'starting' | 'bench' | 'absent' | 'unknown';

export function readLineup(data: unknown, fixture: Fixture): Selection {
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
  if (yamal) return yamal.starter ? 'starting' : 'bench';
  return players.length >= 18 ? 'absent' : 'unknown';
}

export const update = {
  date: '2026-12-18', fixture: '401882754',
  url: 'https://www.fcbarcelona.com/en/football/first-team/news/4625765/hansi-flick-pedri-and-xavi-espart-are-available',
};

export function availability(fixture: Fixture, selection: Selection, lastPlayed: string | undefined, now: number) {
  if (selection !== 'unknown') return selection;
  return fixture.id === update.fixture && now >= Date.parse(update.date) && now < Date.parse('2027-01-02T20:00Z')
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
