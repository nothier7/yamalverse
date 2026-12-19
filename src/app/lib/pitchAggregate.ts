import { type Match } from './pitchMatches.ts';
import { type Player, type Season, type Snapshot, yamalId } from './topRight.ts';
import { leagues } from './pitchClient.ts';

export function aggregate(matches: Match[], season: Season, onlyLiga = false): Snapshot {
  const entries = new Map<string, { p: Player; forward: number; starts: number }>();
  const excluded = new Set<string>();
  const fixtures = new Set<string>();
  let cutoff = '';
  for (const match of matches) {
    if (onlyLiga && match.league !== 'La Liga') continue;
    if (fixtures.has(match.id)) throw Error('Duplicate fixture: ' + match.id);
    fixtures.add(match.id);
    if (match.date > cutoff) cutoff = match.date;
    for (const line of match.lines) {
      if (line.minutes === null) { excluded.add(line.id); continue; }
      const entry = entries.get(line.id) ?? { starts:0, forward:0, p: {
        id:line.id, name:line.name, team:line.team, league:match.league, attacking:false,
        seconds:0, dribbles:0, created:0, shots:0, goals:0, assists:0, carries:0, passes:0,
      }};
      const p = entry.p;
      p.seconds += line.minutes * 60;
      p.team = line.team;
      p.name = line.name;
      if (p.league !== match.league) p.league = 'Multiple leagues';
      if (line.role !== 'sub') entry.starts++;
      if (line.role === 'forward') entry.forward++;
      p.attacking = entry.starts > 0 && entry.forward * 2 >= entry.starts;
      for (const key of ['dribbles','created','shots','goals','assists','carries','passes'] as const) p[key] += line[key];
      entries.set(line.id, entry);
    }
  }
  const players = Array.from(entries.values(), e => e.p)
    .filter(p => p.seconds >= 270 * 60 && !excluded.has(p.id));
  return { players, matches: fixtures.size, cutoff, season, exclusions: excluded.size };
}

export function verifiedSnapshot(matches: Match[], season: Season, onlyLiga = false): Snapshot {
  const competitors = new Set(matches.map(m => m.league));
  if (!Object.values(leagues).every(league => competitors.has(league))) throw Error('Absent league');
  const result = aggregate(matches,season,onlyLiga);
  if (!result.players.some(p => p.id === yamalId) || result.players.length < (onlyLiga ? 100 : 500)) {
    throw Error('Incomplete comparison group');
  }
  return result;
}
