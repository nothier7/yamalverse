import { createClient } from '@supabase/supabase-js';
import { pitchClient } from './pitchClient.ts';
import { createSupabaseServiceClient } from './supabaseServer.ts';
import { yamalId } from './topRight.ts';

const leagues = new Map([
  ['La Liga', 'l_0ErfuF'], ['Champions Lg', 'l_0bfbkO'], ['FIFA World Cup', 'l_1XLtP0'],
]);
const seasons = new Map([['2025/26', '2025/2026'], ['2026/27', '2026/2027']]);

// The archive uses short names. Require BOTH the reviewed provider name and ID.
const opponents = new Map<string, [string, string]>([
  ['Mallorca', ['t_06N2GA', 'Mallorca']],
  ['Levante', ['t_0NnBSa', 'Levante']],
  ['Rayo Vallecano', ['t_17aOG3', 'Rayo Vallecano']],
  ['Real Sociedad', ['t_1hKtUw', 'Real Sociedad']],
  ['Paris S-G', ['t_41iFW3', 'Paris Saint-Germain']],
  ['Girona', ['t_1pKstK', 'Girona']],
  ['Olympiacos', ['t_3rpdJh', 'Olympiacos']],
  ['Real Madrid', ['t_4NZcri', 'Real Madrid']],
  ['Elche', ['t_2PLTQW', 'Elche']],
  ['Club Brugge', ['t_1mTmMO', 'Club Brugge']],
  ['Celta Vigo', ['t_4aQcO7', 'Celta Vigo']],
  ['Athletic Club', ['t_3kZPrE', 'Athletic Club']],
  ['Chelsea', ['t_4R934X', 'Chelsea']],
  ['Deportivo Alaves', ['t_1cpTpB', 'Deportivo Alavés']],
  ['Atletico Madrid', ['t_3NIiXl', 'Atlético Madrid']],
  ['Betis', ['t_0HSzvM', 'Real Betis']],
  ['Frankfurt', ['t_0acTGj', 'Eintracht Frankfurt']],
  ['Osasuna', ['t_0HBI4G', 'Osasuna']],
  ['Villarreal', ['t_4SV4jg', 'Villarreal']],
  ['Espanyol', ['t_3WlXqr', 'Espanyol']],
  ['Real Oviedo', ['t_3x8HUq', 'Real Oviedo']],
  ['FC Copenhagen', ['t_4eCFHQ', 'FC København']],
  ['Newcastle', ['t_2eQl9k', 'Newcastle United']],
  ['Sevilla', ['t_4XayA9', 'Sevilla']],
  ['Cape Verde', ['t_0rmH6L', 'Cape Verde']],
  ['Saudi Arabia', ['t_12qJWW', 'Saudi Arabia']],
  ['Uruguay', ['t_3ZJD1c', 'Uruguay']],
  ['Austria', ['t_2lbA3n', 'Austria']],
  ['Portugal', ['t_4UU5r1', 'Portugal']],
  ['Belgium', ['t_4fEqYQ', 'Belgium']],
  ['France', ['t_2ysHaw', 'France']],
  ['Argentina', ['t_0WmIZB', 'Argentina']],
  ['Valencia', ['t_3TftmE', 'Valencia']],
  ['Feyenoord', ['t_4KvHFN', 'Feyenoord']],
  ['R. Racing Club', ['t_3kAVv6', 'Racing Santander']],
  ['Getafe', ['t_3i7zAH', 'Getafe']],
  ['Galatasaray', ['t_15TWxO', 'Galatasaray']],
  ['Aston Villa', ['t_4RqKpo', 'Aston Villa']],
  ['Deportivo Coruna', ['t_2xafLl', 'Deportivo A Coruña']],
  ['Manchester City', ['t_0UCNPX', 'Manchester City']],
  ['Malaga', ['t_2DcXQn', 'Málaga']],
  ['Slavia Prague', ['t_41GCDg', 'Slavia Prague']],
  ['Sabah FK', ['t_30ZV5A', 'Sabah FK']],
]);

type Row = {
  id: number; date: string; team: string; opponent: string; result_score: string;
  location: string; competition: string; season: string; minutes: number;
};

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function count(n: unknown): n is number {
  return typeof n === 'number' && Number.isSafeInteger(n) && n >= 0;
}

function source(row: Row) {
  const league = leagues.get(row.competition);
  const spain = row.competition === 'FIFA World Cup';
  const season = spain ? '2026' : seasons.get(row.season);
  const name = spain ? 'Spain' : 'Barcelona';
  if (!league || !season || row.team !== name || (spain && row.season !== '2025/26') ||
      !count(row.id) || !count(row.minutes) || !row.minutes || !/^\d{4}-\d\d-\d\d$/.test(row.date)) {
    throw Error('Unsupported fixture #' + row.id);
  }
  const teamId = spain ? 't_486gYN' : 't_32jSEF';
  const path = 'leagues/' + league + '/matches?season=' + encodeURIComponent(season);
  return { league, season, spain, teamId, path };
}

export function passingFixture(row: Row, data: unknown) {
  const { league, season, spain, teamId } = source(row);
  const opponent = opponents.get(row.opponent);
  if (!opponent || !record(data) || !record(data.league) || data.league.id !== league ||
      data.league.season !== season || !Array.isArray(data.matches)) {
    throw Error('Unreviewed opponent or catalogue mismatch #' + row.id);
  }
  // Uruguay–Spain kicked off June 26 locally, June 27 UTC. No general date tolerance.
  const overnight = spain && row.id === 309 && row.opponent === 'Uruguay' && row.date === '2026-06-26';
  const date = overnight ? '2026-06-27' : row.date;
  const found = data.matches.filter(record).filter(game => {
    if (game.status !== 'finished' || game.date !== date || (overnight && game.id !== 'm_3bo3cr')) return false;
    if (!record(game.home_team) || !record(game.away_team) || !count(game.score_home) || !count(game.score_away)) return false;
    const home = game.home_team.id === teamId;
    const own = home ? game.home_team : game.away_team;
    const other = home ? game.away_team : game.home_team;
    const score = home ? [game.score_home, game.score_away] : [game.score_away, game.score_home];
    return own.id === teamId && own.name === row.team && other.id === opponent[0] && other.name === opponent[1]
      && row.location === (spain ? 'Neutral' : home ? 'Home' : 'Away')
      && row.result_score.replace('–', '-') === score.join('-');
  });
  const id = found[0]?.id;
  if (found.length !== 1 || typeof id !== 'string' || !/^m_\w+$/.test(id)
    || data.matches.filter(game => record(game) && game.id === id).length !== 1) {
    throw Error('Expected one finished match #' + row.id);
  }
  return { id, teamId };
}

export function passingLine(fixture: ReturnType<typeof passingFixture>, data: unknown) {
  if (!record(data) || data.match_id !== fixture.id || !Array.isArray(data.players)) throw Error('Wrong match ' + fixture.id);
  const players = data.players.filter(record).filter(line => record(line.player)
    && (line.player.id === yamalId || line.player.name === 'Lamine Yamal'));
  const line = players[0];
  if (players.length !== 1 || line.team_id !== fixture.teamId || !record(line.player)
    || line.player.id !== yamalId || line.player.name !== 'Lamine Yamal'
    || !count(line.minutes_played) || line.minutes_played === 0 || !record(line.passing) || !record(line.carrying)
    || !count(line.passing.progressive_passes) || !count(line.carrying.progressive_carries)) {
    throw Error('Invalid or ambiguous player data ' + fixture.id);
  }
  return {
    pitchapi_match_id: fixture.id,
    pitchapi_progressive_passes: line.passing.progressive_passes,
    pitchapi_progressive_carries: line.carrying.progressive_carries,
  };
}

type Options = { write: boolean; limit?: number; signal?: AbortSignal };

// Appearances can be imported after the provider refresh, even on a day with
// no snapshot change. A missing report must not fail an already published job.
export async function syncRecentPassing(key: string) {
  try {
    const { missing, applied } = await syncPassing(key, { write: true, limit: 4, signal: AbortSignal.timeout(12000) });
    return { applied, remaining: missing - applied };
  } catch {
    return { deferred: true };
  }
}

export async function syncPassing(key: string, { write, limit, signal }: Options) {
  signal?.throwIfAborted();
  if (limit !== undefined && (!count(limit) || !limit)) throw Error('Invalid sync limit');
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon || !/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url)) throw Error('Invalid public Supabase configuration');
  const reader = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const table = 'yamal_matches';
  const fields = 'id,date,team,opponent,competition,season,result_score,location,minutes';
  const query = reader.from(table).select(fields, { count: 'exact' })
    .in('competition', [...leagues.keys()]).in('season', [...seasons.keys()])
    .is('pitchapi_match_id', null).is('pitchapi_progressive_passes', null).is('pitchapi_progressive_carries', null)
    .order('date', { ascending: false });
  if (signal) query.abortSignal(signal);
  const result = await query;
  if (result.error || !result.data || result.data.length !== result.count) throw Error('Incomplete passing archive read');
  const rows: Row[] = result.data.slice(0, limit);
  const missing = result.data.length;
  if (!rows.length) return { missing, proposed: [], applied: 0 };

  const api = pitchClient(key, signal);
  const paths = new Set(rows.map(row => source(row).path));
  const groups = new Map(await Promise.all(Array.from(paths, async path => [path, await api(path)] as const)));
  const games = rows.map(row => passingFixture(row, groups.get(source(row).path)));
  if (new Set(games.map(game => game.id)).size !== games.length) throw Error('Duplicate provider fixture');
  const proposed = [];
  // Validate the entire batch before the first conditional update.
  for (let i = 0; i < games.length; i += 4) {
    const batch = await Promise.all(games.slice(i, i + 4).map(async (game, j) => {
      const data = await api('matches/' + game.id + '/advanced/players');
      return { id: rows[i + j].id, ...passingLine(game, data) };
    }));
    proposed.push(...batch);
  }
  if (write !== true) return { missing, proposed, applied: 0 };
  const writer = createSupabaseServiceClient();
  for (const [i, { id, ...values }] of proposed.entries()) {
    signal?.throwIfAborted();
    const update = writer.from(table).update(values).match(rows[i])
      .is('pitchapi_match_id', null).is('pitchapi_progressive_passes', null).is('pitchapi_progressive_carries', null)
      .select('id');
    if (signal) update.abortSignal(signal);
    const saved = await update.single();
    if (saved.error || saved.data?.id !== id) throw Error('Passing update conflict #' + id);
  }
  const verify = reader.from(table).select('id,pitchapi_match_id,pitchapi_progressive_passes,pitchapi_progressive_carries')
    .in('id', proposed.map(row => row.id));
  if (signal) verify.abortSignal(signal);
  const { data, error } = await verify;
  if (error || !data || data.length !== proposed.length || proposed.some(row => !data.some(actual =>
    actual.id === row.id && actual.pitchapi_match_id === row.pitchapi_match_id
    && actual.pitchapi_progressive_passes === row.pitchapi_progressive_passes
    && actual.pitchapi_progressive_carries === row.pitchapi_progressive_carries))) {
    throw Error('Passing public readback mismatch');
  }
  return { missing, proposed, applied: proposed.length };
}
