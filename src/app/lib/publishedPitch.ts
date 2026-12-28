import { leagues } from './pitchClient.ts';
import { floors, seasons, yamalId, type Player, type Season, type Snapshot } from './topRight.ts';

const competitions = Object.values(leagues);
const validLeagues = new Set([...competitions, 'Multiple leagues']);

// No preview, local rehearsal or standalone build may read private storage.
export function cloudflarePitchSource(env: Record<string, string | undefined>) {
  if (env.YV_PRERENDER_SHELL === 'true') return 'build';
  return env.YV_ENVIRONMENT === 'production' && !env.VERCEL_ENV ? 'live' : 'asset';
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function count(value: unknown) {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
    throw Error('Invalid published count');
  }
  return value;
}

function label(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 128 && value.trim() !== '' && !/[\p{Cc}<>]/u.test(value);
}

function player(value: unknown): Player {
  if (!record(value)) throw Error('Invalid published player');
  const { id, name, team, league, attacking } = value;
  const seconds = count(value.seconds);
  const shots = count(value.shots);
  const goals = count(value.goals);
  if (typeof id !== 'string' || !/^p_[\w-]{1,48}$/.test(id) || !label(name) || !label(team) ||
      typeof league !== 'string' || !validLeagues.has(league) || typeof attacking !== 'boolean' ||
      seconds < floors[0] * 60 || seconds % 60 !== 0 || goals > shots) {
    throw Error('Invalid published player');
  }
  return {
    id, name, team, league, attacking, seconds, shots, goals,
    dribbles: count(value.dribbles), created: count(value.created), assists: count(value.assists),
    carries: count(value.carries), passes: count(value.passes),
  };
}

// Reconstruct only the public chart inputs, never forward the storage object.
export function publishedPitch(value: unknown, season: Season, liga: boolean): Snapshot {
  if (!record(value) || !Object.hasOwn(seasons, season) || value.season !== season ||
      !Array.isArray(value.players) || value.players.length < (liga ? 100 : 500)) {
    throw Error('Incomplete published comparison');
  }
  const { cutoff } = value;
  const matches = count(value.matches);
  if (!matches || typeof cutoff !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(cutoff) ||
      cutoff < season + '-07-01' || cutoff >= (Number(season) + 1) + '-07-01' ||
      !Number.isFinite(Date.parse(cutoff)) || new Date(cutoff).toISOString().slice(0, 10) !== cutoff) {
    throw Error('Invalid published coverage');
  }

  const ids = new Set<string>();
  const seen = new Set<string>();
  const players: Player[] = [];
  for (const input of value.players) {
    const p = player(input);
    if (ids.has(p.id) || (liga && p.league !== 'La Liga')) throw Error('Invalid published group');
    players.push(p);
    ids.add(p.id);
    seen.add(p.league);
  }
  if (!ids.has(yamalId) || (!liga && !competitions.every(league => seen.has(league)))) {
    throw Error('Incomplete published group');
  }
  return { cutoff, season, matches, exclusions: count(value.exclusions), players };
}
