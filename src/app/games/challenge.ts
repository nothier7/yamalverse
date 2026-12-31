import { SITE_ORIGIN } from '../lib/siteOrigin.ts';
import { dailyResults, dayMs, games, titles, type Game, type Scorecard } from './daily.ts';

type Challenge = { game: Game | 'all'; points: number };

export function challengeHash(card: Scorecard, active: Game): string {
  if (!Number.isSafeInteger(card.day) || card.day < 0) return '#' + active;
  const { completed, total } = dailyResults(card);
  if (completed.length === games.length) return `#all/${card.day}/${total}`;
  const result = completed.find(entry => entry.game === active);
  return result ? `#${active}/${card.day}/${result.points}` : '#' + active;
}

// A link sets a target, never a saved score. An optional tab on a full-card
// challenge changes the visible game without changing the target.
export function readChallenge(hash: string, today: number): Challenge | null {
  if (!Number.isSafeInteger(today) || today < 0 || !hash.startsWith('#') || hash.length > 64) return null;
  const parts = hash.slice(1).split('/');
  const [scope, day, value, tab] = parts;
  if (parts.length < 3 || parts.length > 4 || day !== String(today)) return null;
  const game = scope === 'all' ? scope : games.find(name => name === scope);
  if (!game || (tab !== undefined && (game !== 'all' || !games.some(name => name === tab)))) return null;
  const points = Number(value);
  const limit = game === 'all' ? games.length * 5 : 5;
  if (!Number.isInteger(points) || String(points) !== value || points < 0 || points > limit) return null;
  return { game, points };
}

export function shareText(card: Scorecard, active: Game) {
  const { completed, total } = dailyResults(card);
  const date = new Date(card.day * dayMs).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  });
  const fullTime = completed.length === games.length;
  return [
    'Yamalverse · ' + date,
    ...completed.map(({ game, points }) =>
      titles[game] + '  ' + '🟩'.repeat(points) + '⬜'.repeat(5 - points) + '  ' + points + '/5'),
    fullTime ? (total === 15 ? 'Can you match my 15/15?' : 'Can you beat my ' + total + '/15?') : 'Your turn!',
    SITE_ORIGIN + '/games' + challengeHash(card, active),
  ].join('\n');
}
