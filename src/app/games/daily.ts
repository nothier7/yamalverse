import { kickScore, validKickMove } from './kickRules.ts';
import { missingScore, validMissingMove } from './missingRules.ts';
import { rankScore, validRankMove } from './rankRules.ts';

export const dayMs = 86_400_000;
export const utcDay = (time: number) => Math.floor(time / dayMs);
export const games = ['dead-ball', 'missing-five', 'blind-rank'] as const;
export type Game = typeof games[number];
export const titles = { 'dead-ball': 'Dead Ball', 'missing-five': 'Missing Five', 'blind-rank': 'Blind Rank' };
const scores = { 'dead-ball': kickScore, 'missing-five': missingScore, 'blind-rank': rankScore };
const accepts = { 'dead-ball': validKickMove, 'missing-five': validMissingMove, 'blind-rank': validRankMove };

export type Scorecard = {
  day: number;
  previousStreak: number;
  moves: Record<Game, readonly number[]>;
};

export function startDay(day: number, previousStreak = 0): Scorecard {
  return { day, previousStreak, moves: { 'dead-ball': [], 'missing-five': [], 'blind-rank': [] } };
}

export function score(card: Scorecard, game: Game) {
  return scores[game](card.day, card.moves[game]);
}

export function streak(card: Scorecard) {
  return card.previousStreak + Number(games.some(game => score(card, game) !== null));
}

export function appendMove(card: Scorecard, game: Game, choice: number): Scorecard {
  const moves = card.moves[game];
  if (score(card, game) !== null || !accepts[game](card.day, moves, choice)) return card;
  return { ...card, moves: { ...card.moves, [game]: [...moves, choice] } };
}

// Negative seeds are isolated from calendar dates. A practice card never
// enters local storage or contributes to a daily score or streak.
export function practiceCard(day: number, round: number) {
  return startDay(-day * 10007 - round);
}

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// Replay only valid moves. Never trust a saved score or carry one game's corruption into another.
export function restoreCard(json: string | null, today: number): Scorecard {
  if (!json || json.length > 1024) return startDay(today);
  let value: unknown;
  try { value = JSON.parse(json); } catch { return startDay(today); }
  if (!object(value) || !object(value.moves) || (value.day !== today && value.day !== today - 1)) return startDay(today);
  const prior = value.previousStreak;
  let card = startDay(value.day, typeof prior === 'number' && Number.isInteger(prior) && prior >= 0 && prior <= today ? prior : 0);
  for (const game of games) {
    const moves = value.moves[game];
    if (!Array.isArray(moves) || moves.length > (game === 'blind-rank' ? 6 : 5)) continue;
    for (const choice of moves) {
      const next = appendMove(card, game, choice);
      if (next === card) break;
      card = next;
    }
  }
  if (card.day === today) return card;
  return startDay(today, games.some(game => score(card, game) !== null) ? streak(card) : 0);
}

export function dailyResults(card: Scorecard) {
  const completed = games.flatMap(game => {
    const points = score(card, game);
    return points === null ? [] : [{ game, points }];
  });
  return { completed, total: completed.reduce((sum, entry) => sum + entry.points, 0) };
}
