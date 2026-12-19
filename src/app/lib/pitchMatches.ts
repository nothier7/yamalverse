import { leagues } from './pitchClient.ts';

export type Fixture = {
  id: string; league: string; date: string;
  home: string; away: string; homeId: string; awayId: string; score: string;
};

export type Line = {
  id: string; name: string; team: string; minutes: number | null;
  dribbles: number; created: number; passes: number; carries: number;
  shots: number; goals: number; assists: number;
  role: 'forward' | 'other' | 'sub';
};

export type Match = Fixture & { lines: Line[]; fetched: string };
export type Archive = { season: string; version: 1; matches: Match[] };

function object(v: unknown): Record<string, unknown> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw Error('Invalid PitchAPI object');
  return v as Record<string, unknown>;
}

function array(v: unknown): unknown[] {
  if (!Array.isArray(v)) throw Error('Invalid PitchAPI array');
  return v;
}

function str(v: unknown) {
  if (typeof v !== 'string' || !v.trim()) throw Error('Missing PitchAPI string');
  return v;
}

function count(v: unknown) {
  if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 0) throw Error('Invalid PitchAPI count');
  return v;
}

export function fixtures(raw: unknown, leagueId: string): Fixture[] {
  const league = Object.entries(leagues).find(([id]) => id === leagueId)?.[1];
  if (!league) throw Error('Unknown league');
  return array(object(raw).matches).map(object).filter(m => m.status === 'finished').map(m => {
    const home = object(m.home_team), away = object(m.away_team);
    const id = str(m.id), date = str(m.date);
    if (!/^m_\w+$/.test(id) || !/^\d{4}-\d\d-\d\d$/.test(date)) throw Error('Invalid match ID or date');
    return { id, league, date, home: str(home.name), away: str(away.name),
      homeId: str(home.id), awayId: str(away.id), score: count(m.score_home)+'-'+count(m.score_away) };
  });
}

function starters(data: unknown) {
  const result = new Map<string, boolean>();
  for (const key of ['home','away']) {
    const lineup = array(object(object(data)[key]).starters);
    if (lineup.length !== 11) throw Error('Incomplete lineup');
    for (const item of lineup) {
      const row = object(item);
      result.set(str(row.player_id), count(row.position_id) >= 80);
    }
  }
  return result;
}

type Attempts = { shots: number; goals: number };
class MissingShotReport extends Error {}

// Some event IDs are placeholders shared by multiple players, even within a match.
// Only accept per-player totals if the differences explain every unmatched attempt.
function reconcile(
  report: unknown, roster: Map<string, Record<string, unknown>>,
  attempts: Map<string, Attempts>, missing: Map<string, Attempts>,
) {
  if (report === undefined) throw new MissingShotReport();
  for (const player of array(report).map(object)) {
    const gap = missing.get(str(player.team_id));
    if (!gap) continue;
    const id = str(object(player.player).id);
    if (!roster.has(id) || roster.get(id)?.team_id !== player.team_id || !player.stats) continue;
    const group = array(player.stats).map(object).find(g=>g.key === 'top_stats');
    if (!group) continue;
    const stats = object(group.stats);
    if (!stats['Total shots'] || !stats.Goals) continue;
    const shots = count(object(object(stats['Total shots']).stat).value);
    const goals = count(object(object(stats.Goals).stat).value);
    const known = attempts.get(id) ?? {shots:0,goals:0};
    const extra = shots - known.shots, scored = goals - known.goals;
    if (extra === 0 && scored === 0) continue;
    if (scored < 0 || extra < scored || scored > gap.goals || extra - scored > gap.shots - gap.goals) {
      throw Error('Cannot reconcile player shot counts');
    }
    gap.shots -= extra;
    gap.goals -= scored;
    attempts.set(id,{shots,goals});
  }
  if (Array.from(missing.values()).some(g => g.shots || g.goals)) throw Error('Cannot reconcile unmatched attempts');
}

function shooting(data: unknown, game: Fixture, roster: Record<string, unknown>[], report?: unknown) {
  const result = new Map<string, Attempts>();
  const periods = array(object(data).periods);
  if (!periods.length) throw Error('Missing shot periods');
  let goals = 0;
  const missing = new Map<string, Attempts>();
  const byId = new Map(roster.map(r=>[str(object(r.player).id),r]));
  for (const period of periods) {
    for (const entry of array(object(period).shots)) {
      const event = object(entry);
      const scored = str(event.event_type) === 'Goal';
      if (scored) goals++;
      if (event.is_own_goal === true) continue;
      const actor = object(event.player);
      let id = str(actor.id);
      if (byId.get(id)?.team_id !== event.team_id) {
        const peers = roster.filter(p => actor.name && p.team_id === event.team_id && object(p.player).name === actor.name);
        if (peers.length !== 1) {
          const team = str(event.team_id);
          const gap = missing.get(team) ?? {shots:0, goals:0};
          gap.shots++;
          if (scored) gap.goals++;
          missing.set(team,gap);
          continue;
        }
        id = str(object(peers[0].player).id);
      }
      const record = result.get(id) ?? { shots: 0, goals: 0 };
      record.shots++;
      if (scored) record.goals++;
      result.set(id,record);
    }
  }
  if (goals !== game.score.split('-').reduce((n,part)=>n+Number(part),0)) throw Error('Incomplete goal timeline');
  if (missing.size) reconcile(report,byId,result,missing);
  return result;
}

export async function loadMatch(match: Fixture, get: (path:string)=>Promise<unknown>, fetched: string) {
  const [advanced,shots,lineups] = await Promise.all([get('advanced/players'),get('shots'),get('lineups')]);
  try {
    return parseMatch(match,advanced,shots,lineups,fetched);
  } catch (error) {
    if (!(error instanceof MissingShotReport)) throw error;
    return parseMatch(match,advanced,shots,lineups,fetched,await get('players'));
  }
}

export function parseMatch(match: Fixture, advanced: unknown, shots: unknown, lineups: unknown, fetched: string, report?: unknown): Match {
  for (const data of [advanced, shots, lineups]) {
    if (object(data).match_id !== match.id) throw Error('Mismatched PitchAPI fixture');
  }
  const starting = starters(lineups);
  const roster = array(object(advanced).players).map(object);
  const attempts = shooting(shots,match,roster,report);
  const lines: Line[] = [];
  const ids = new Set<string>();
  for (const row of roster) {
    const id = str(object(row.player).id);
    if (ids.has(id)) throw Error('Duplicate match player');
    ids.add(id);
    if (row.goalkeeping != null) continue;
    const home = row.team_id === match.homeId;
    if (!home && row.team_id !== match.awayId) throw Error('Wrong team');
    const carry = object(row.carrying), pass = object(row.passing);
    lines.push({
      id, name: str(object(row.player).name), team: home ? match.home : match.away,
      minutes: row.minutes_played === null ? null : count(row.minutes_played),
      dribbles: count(carry.take_ons_won), created: count(object(row.creation).chances_created),
      passes: count(pass.progressive_passes), carries: count(carry.progressive_carries),
      assists: count(pass.assists), ...(attempts.get(id) ?? {shots: 0, goals: 0}),
      role: !starting.has(id) ? 'sub' : starting.get(id) ? 'forward' : 'other',
    });
  }
  if (lines.length < 20) throw Error('Incomplete match stats');
  return { ...match, lines, fetched };
}
