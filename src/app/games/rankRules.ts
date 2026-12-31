import { randomFor } from './dailyRandom.ts';
import { rankPlayers } from './rankData.ts';

const categories = [
  { metric: 'goals', label: 'Goals', low: 5, high: 13 },
  { metric: 'dribbles', label: 'Successful dribbles', low: 17, high: 44 },
  { metric: 'created', label: 'Chances created', low: 23, high: 55 },
] as const;

export const rankSlots = [0, 1, 2, 3, 4] as const;
export const stand = 5;
// Moves 6–15 each encode one unordered pair of slots, not player indices.
const swaps = rankSlots.flatMap(a => rankSlots.slice(a + 1).map(b => [a, b] as const));

export function swapMove(first: number, second: number) {
  const pair = swaps.findIndex(([a, b]) => (a === first && b === second) || (a === second && b === first));
  return pair < 0 ? null : stand + 1 + pair;
}

export function rankRound(day: number) {
  const random = randomFor(day, 16);
  const pick = (size: number) => Math.floor(random() * size);
  const { metric, label, low, high } = categories[((day % 3) + 3) % 3];
  const players: typeof rankPlayers = [];
  // Two close calls in the middle, a low and a high anchor, then a wildcard.
  // Draw without replacing clubs or stat totals. Shuffle separately so the
  // order of the categories above gives no hint about the player on screen.
  for (const group of ['middle', 'middle', 'low', 'high', 'any']) {
    const options = rankPlayers.filter(player => {
      const value = player[metric];
      if (group === 'middle' && (value <= low || value >= high)) return false;
      if (group === 'low' && value > low) return false;
      if (group === 'high' && value < high) return false;
      return players.every(other => other[metric] !== value && other.team !== player.team);
    });
    players.push(options[pick(options.length)]);
  }
  for (let i = players.length - 1; i > 0; i--) {
    const j = pick(i + 1);
    [players[i], players[j]] = [players[j], players[i]];
  }
  const sorted = [...players].sort((a, b) => b[metric] - a[metric]);
  const answer = [...players.map(player => sorted.indexOf(player)), stand];
  return { metric, label, players, answer };
}

export function validRankMove(day: number, moves: readonly number[], choice: number) {
  if (!Number.isSafeInteger(day) || moves.length > 5 || !Number.isInteger(choice)) return false;
  const used = new Set(moves);
  if (used.size !== moves.length) return false;
  for (const slot of used) if (!Number.isInteger(slot) || slot < 0 || slot >= 5) return false;
  if (moves.length === 5) return choice >= stand && choice <= stand + swaps.length;
  return choice >= 0 && choice < 5 && !used.has(choice);
}

// Positions in deal order, with the optional last move applied.
export function rankPositions(moves: readonly number[]) {
  const positions = moves.slice(0, 5);
  const swap = swaps[moves[5] - stand - 1];
  if (!swap) return positions;
  const [a, b] = swap;
  return positions.map(slot => slot === a ? b : slot === b ? a : slot);
}

export function rankScore(day: number, moves: readonly number[]): number | null {
  if (moves.length !== 6 || !validRankMove(day, moves.slice(0, 5), moves[5])) return null;
  const { answer } = rankRound(day);
  return rankPositions(moves).filter((slot, i) => slot === answer[i]).length;
}
