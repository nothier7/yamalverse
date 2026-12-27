import { cache } from 'react';
import { buildMatchup, compareAt, type Game, type Matchup, type Opponents, type Selection } from '../lib/careerRace';
import { messiArchive } from '../lib/messiArchive';
import { ronaldoArchive } from '../lib/ronaldoArchive';
import { getMatchLog, type MatchLogRow } from '../lib/queries/getMatchLog';

// One archive read for the page and its metadata. Never compare partial careers.
export function raceData(rows: MatchLogRow[] | null, rival: Matchup) {
  if (!rows?.length) return null;
  const yamal: Game[] = [];
  for (const { type, id, date, opponent, goals, assists, minutes } of rows) {
    if (!type || !Number.isFinite(Date.parse(date))) return null;
    yamal.push({ type, id, date, opponent, goals, assists, minutes });
  }
  const opponents: Opponents = rival === 'both'
    ? { rival, archive: { messi: messiArchive, ronaldo: ronaldoArchive } }
    : { rival, archive: rival === 'messi' ? messiArchive : ronaldoArchive };
  return { yamal, opponents };
}

export const getRaceData = cache(async (rival: Matchup) => raceData(await getMatchLog(), rival));

export async function getRaceSnapshot(rival: Matchup, selection: Selection) {
  const data = await getRaceData(rival);
  if (!data) return null;
  const race = buildMatchup(data.yamal, data.opponents, selection.mode, selection.team);
  return race.max > 0 ? { race, score: compareAt(race, selection.at) } : null;
}
