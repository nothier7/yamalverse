import { randomFor } from './dailyRandom.ts';
import { playerNames, sheets } from './missingData.ts';

// Convert ESPN's roster order to midfield/forward lines as seen from behind the goal.
const lines = {
  '4-3-3': [[9, 8, 10], [6, 5, 7], [3, 1, 2, 4], [0]],
  '4-2-3-1': [[8], [9, 5, 10], [6, 7], [3, 1, 2, 4], [0]],
  '3-4-2-1': [[8], [9, 10], [6, 4, 5, 7], [2, 1, 3], [0]],
  '4-1-4-1': [[10], [8, 6, 7, 9], [3], [4, 1, 2, 5], [0]],
};

function shuffle<T>(items: T[], random: () => number) {
  const deck = items.slice();
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[j], deck[i]] = [deck[i], deck[j]];
  }
  return deck;
}

// Every fixture appears once before a repeat. The five blanks still vary per visit to that fixture.
const fixtures = shuffle(sheets, randomFor(0, 23));

export function missingRound(day: number) {
  const random = randomFor(day, 2);
  const index = ((day % fixtures.length) + fixtures.length) % fixtures.length;
  const [id, date, team, opponent, competition, formation, xi, subs] = fixtures[index];
  const starters = xi.map(i => playerNames[i]);
  const hidden = shuffle(xi.slice(1), random).slice(0, 5);
  const bench = shuffle(subs, random).slice(0, 5);
  const choices = shuffle([...hidden, ...bench], random).map(i => playerNames[i]);
  const answer = choices.reduce((mask, name, i) => starters.includes(name) ? mask | (1 << i) : mask, 0);
  return { match: { id, date, team, opponent, competition, formation }, starters, choices, answer,
    rows: lines[formation].map(row => row.map(i => starters[i])) };
}

export function missingCount(mask: number) {
  let count = 0;
  for (let n = mask; n; n &= n - 1) count++;
  return count;
}

// Ten bits, one per name. A different tap order cannot spend a second attempt.
function isSelection(mask: number) {
  return Number.isInteger(mask) && mask > 0 && mask < 1024 && missingCount(mask) === 5;
}

export function validMissingMove(day: number, moves: readonly number[], choice: number) {
  return moves.length < 5 && isSelection(choice) && !moves.includes(choice) && !moves.includes(missingRound(day).answer);
}

export function missingScore(day: number, moves: readonly number[]): number | null {
  if (!moves.length || moves.length > 5 || new Set(moves).size !== moves.length || !moves.every(isSelection)) return null;
  const hit = moves.indexOf(missingRound(day).answer);
  if (hit !== -1) return hit === moves.length - 1 ? 5 - hit : null;
  return moves.length === 5 ? 0 : null;
}

type Clue = { kind: 'starter' | 'sub'; index: number };

export function missingClues(answer: number, moves: readonly number[]) {
  const clues: Clue[] = [];
  if (moves.length >= 3 && moves[2] !== answer) {
    clues.push({ kind: 'starter', index: 31 - Math.clz32(answer & ~moves[2]) });
  }
  if (moves.length >= 4 && moves[3] !== answer) {
    clues.push({ kind: 'sub', index: 31 - Math.clz32(moves[3] & ~answer) });
  }
  return clues;
}

// Count only what the player can deduce from the feedback and the two late hints.
const selections = Array.from({ length: 1024 }, (_, mask) => mask).filter(isSelection);

export function possibleLineups(answer: number, moves: readonly number[]) {
  const clues = missingClues(answer, moves);
  const counts = moves.map(move => missingCount(move & answer));
  return selections.filter(mask =>
    moves.every((move, i) => missingCount(mask & move) === counts[i]) &&
    clues.every(clue => Boolean(mask & (1 << clue.index)) === (clue.kind === 'starter'))
  ).length;
}
