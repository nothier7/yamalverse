import lineups from '../../../scripts/backfills/espn-lineups.json' with { type: 'json' };
import ledger from '../../../scripts/backfills/score-sequences.json' with { type: 'json' };
import { competitionKey } from './competitionKey.ts';
import { readMatchRating, readMatchScore } from './matchSummary.ts';
import type { MatchLogRow } from './queries/getMatchLog';
import type { Start } from './teammates.ts';
import { sharedIntervals } from './partnershipArchive.ts';
import type { PitchGame } from './partnership.ts';

type Fixture = Pick<MatchLogRow, 'id' | 'date' | 'opponent' | 'team' | 'result_score' | 'competition' |
  'season' | 'rating' | 'minutes' | 'goals' | 'assists'>;
const events = new Map(ledger.reports.map(row => [row.id, row]));
const names: Record<string, string> = lineups.players;

// Join to the reviewed goal/assist ledger, not ESPN's assist attribution.
// Keep the two raw archives and substitutions out of the browser bundle.
export function teammatesArchive(rows: readonly Fixture[]) {
  const matches = new Map<number, Fixture | null>();
  for (const row of rows) matches.set(row.id, matches.has(row.id) ? null : row);
  const starts: Start[] = [];
  const pitch: PitchGame[] = [];
  const players: Record<number, string> = {};
  let verified = 0;
  for (const { id, date, match, xi } of lineups.reports) {
    const row = matches.get(id), event = events.get(id);
    if (!row || !event || row.date !== date || event.date !== date || !event.url.endsWith('?event=' + match)
        || event.team !== row.team || event.opponent !== row.opponent || !row.competition
        || competitionKey(event.competition) !== competitionKey(row.competition)) continue;
    const score = readMatchScore(row.result_score);
    if (!score || event.score !== score.teamScore + '-' + score.opponentScore
        || row.goals !== event.goals.filter(g => g.role === 'goal').length
        || row.assists !== event.goals.filter(g => g.role === 'assist').length) continue;
    const ids = xi.map(([player]) => player).filter((n): n is number => typeof n === 'number' && !!names[n]);
    if (ids.length !== 11 || new Set(ids).size !== 11) continue;
    verified++;
    const club = row.team === 'Barcelona';
    const game = {
      id, date, match, opponent: event.opponent, team: club ? 'club' : 'international',
      competition: competitionKey(row.competition),
      period: club ? row.season : date.slice(0, 4), goals: row.goals, assists: row.assists,
    } satisfies Omit<Start, 'teammates' | 'minutes' | 'rating'>;
    const times = sharedIntervals({ id, match, xi: ids, yamal: lineups.playerId, goals: event.goals });
    if (times && times.overlaps.every(([player]) => names[player])) {
      for (const [player] of times.overlaps) players[player] = names[player];
      pitch.push({ ...game, ...times });
    }
    if (!ids.includes(lineups.playerId)) continue;
    const teammates = ids.filter(n => n !== lineups.playerId);
    for (const player of teammates) players[player] = names[player];
    starts.push({
      ...game, teammates,
      minutes: row.minutes !== null && row.minutes > 0 ? row.minutes : null, rating: readMatchRating(row.rating),
    });
  }
  starts.sort((a, b) => b.date.localeCompare(a.date));
  pitch.sort((a, b) => b.date.localeCompare(a.date));
  return { starts, pitch, players, verified, through: lineups.through, appearances: rows.length };
}
