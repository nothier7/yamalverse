import shots from '../../../scripts/backfills/espn-shot-recipients.json' with { type: 'json' };
import assists from '../../../scripts/backfills/assist-recipients.json' with { type: 'json' };
import lineups from '../../../scripts/backfills/espn-lineups.json' with { type: 'json' };
import scores from '../../../scripts/backfills/score-sequences.json' with { type: 'json' };
import duration from '../../../scripts/backfills/impact-duration.json' with { type: 'json' };
import { competitionKey } from './competitionKey.ts';
import { readMatchScore } from './matchSummary.ts';
import type { MatchLogRow } from './queries/getMatchLog';

export type ChanceFixture = Pick<MatchLogRow, 'id' | 'date' | 'team' | 'opponent' | 'result_score' |
  'competition' | 'goals' | 'assists'>;

export type ChanceEvent = {
  link: string;
  player: number;
  minute: string;
  outcome: 'goals' | 'saved' | 'blocked' | 'woodwork' | 'missed';
  source: 'ESPN' | 'LaLiga';
  url: string;
};

const names: Record<number, string> = lineups.players;
const scoresById = new Map(scores.reports.map(r => [r.id, r]));
const lineupsById = new Map(lineups.reports.map(r => [r.id, r]));
const assistsById = new Map(assists.reports.map(r => [r.id, r]));
const gapsById = new Map(shots.gaps.map(r => [r.id, r]));
const scoringPlays = new Set(scores.reports.flatMap(r => r.goals.map(g => g.event)));
const laLiga = new Map(duration.regulationChecks.map(r => [r.id, r.url]));
for (const { id, url } of shots.reviews) if (url?.startsWith('https://www.laliga.com/')) laLiga.set(id, url);

export function recipientName(id: number) {
  return names[id];
}

function outcome(result: unknown) {
  switch (result) {
    case 'bar': case 'left post': case 'right post': return 'woodwork';
    case 'saved': case 'blocked': case 'missed': return result;
    default: return null;
  }
}

// A first-half stoppage-time shot precedes the 46th minute, even when
// its elapsed minute is higher. ESPN supplies e.g. "45'+8'".
function eventTime({ minute }: ChanceEvent) {
  const [base, added = 0] = minute.replaceAll("'", '').split('+').map(Number);
  return base * 100 + added;
}

// Keep source identifiers separate. A paired play and a commentary-only
// credit can refer to the same ESPN sequence. LaLiga uses a different index.
function reviewedGame(row: typeof shots.reports[number]) {
  const { id } = row;
  const fixture = scoresById.get(id), lineup = lineupsById.get(id), credit = assistsById.get(id);
  if (!fixture || !lineup || lineup.date !== fixture.date || !fixture.url.endsWith('?event=' + lineup.match)) return null;
  if (credit && (credit.url !== fixture.url || credit.date !== fixture.date || credit.team !== fixture.team ||
      credit.opponent !== fixture.opponent || credit.score !== fixture.score || credit.assists !== credit.goals.length)) return null;
  const credits = credit?.goals ?? [];
  const goalIds = fixture.goals.filter(g => g.role === 'assist').map(g => g.event);
  if (credits.length !== goalIds.length || credits.some((g, i) => g.eventId !== goalIds[i] || g.name !== names[g.playerId])) return null;

  const players = new Set([...lineup.xi, ...lineup.changes].map(([player]) => player)
    .filter((player): player is number => typeof player === 'number'));
  if (!players.delete(shots.playerId)) return null;
  const espn = 'https://www.espn.com/soccer/commentary/_/gameId/' + lineup.match;
  const events: ChanceEvent[] = [];
  const plays = new Set<number>(), sequences = new Set<number>(), indices = new Set<number>();
  for (const goal of credits) {
    if (plays.has(goal.eventId) || !players.has(goal.playerId)) return null;
    plays.add(goal.eventId);
    events.push({ link: 'goal:' + goal.eventId, player: goal.playerId, minute: goal.minute, outcome: 'goals', source: 'ESPN', url: espn });
  }
  for (const [sequence, play, , minute, , , player, result] of row.shots ?? []) {
    const kind = outcome(result);
    if (!kind || typeof sequence !== 'number' || typeof play !== 'number' || typeof minute !== 'string' ||
        typeof player !== 'number' || !players.has(player) || !names[player] || scoringPlays.has(play) ||
        plays.has(play) || sequences.has(sequence)) return null;
    plays.add(play);
    sequences.add(sequence);
    events.push({ link: 'play:' + play, player, minute, outcome: kind, source: 'ESPN', url: espn });
  }
  for (const [sequence, minute, , player, result] of row.commentary ?? []) {
    const kind = outcome(result);
    if (!kind || typeof sequence !== 'number' || typeof minute !== 'string' || typeof player !== 'number' ||
        !players.has(player) || !names[player] || sequences.has(sequence)) return null;
    sequences.add(sequence);
    events.push({ link: 'commentary:' + sequence, player, minute, outcome: kind, source: 'ESPN', url: espn });
  }
  for (const [index, , minute, name, result] of row.laliga ?? []) {
    const kind = outcome(result), url = laLiga.get(id);
    const candidates = [...players].filter(player => names[player] === name);
    if (!kind || !url || typeof index !== 'number' || indices.has(index) ||
        typeof minute !== 'number' || candidates.length !== 1) return null;
    indices.add(index);
    events.push({ link: 'laliga:' + index, player: candidates[0], minute: minute + "'", outcome: kind, source: 'LaLiga', url });
  }
  const gap = gapsById.get(id);
  if (gap && (gap.fotmob[0] !== events.length + 1 || gap.fotmob[1] !== credits.length)) return null;
  events.sort((a, b) => eventTime(a) - eventTime(b));
  return {
    id, date: fixture.date, team: fixture.team, opponent: fixture.opponent, score: fixture.score,
    competition: competitionKey(fixture.competition), goals: fixture.goals.filter(g => g.role === 'goal').length,
    assists: credits.length, gap: !!gap, espn, events,
  };
}

const games = new Map(shots.reports.map(row => [row.id, reviewedGame(row)]));
export const chanceThrough = shots.through;

export function chanceGame(row: ChanceFixture) {
  const game = games.get(row.id), score = readMatchScore(row.result_score);
  if (!game || !score || game.date !== row.date || game.team !== row.team || game.opponent !== row.opponent ||
      !row.competition || game.competition !== competitionKey(row.competition) ||
      game.score !== score.teamScore + '-' + score.opponentScore ||
      game.goals !== row.goals || game.assists !== row.assists) return null;
  return game;
}
