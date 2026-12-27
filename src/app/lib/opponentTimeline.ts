import { contributionLog } from './clutch.ts';
import type { HeadToHead } from './headToHead';
import type { Locale } from './locale';
import { OPPONENT_PROFILES, type OpponentProfile } from './opponents.ts';

export function opponentTimeline(matches: HeadToHead['matches']) {
  return matches.toReversed().map(match => {
    const { id, date, result_score: score, goals, assists } = match;
    return {
      id, date, score, goals, assists,
      total: goals === null || assists === null ? null : goals + assists,
      events: contributionLog(match),
    };
  });
}

export function opponentPreview(slug: string, locale: Locale, square = false) {
  const q = new URLSearchParams({ opponent: slug, locale });
  if (square) q.set('format', 'square');
  return '/opponents/preview?' + q;
}

export function readOpponentPreview(q: URLSearchParams): { profile: OpponentProfile; locale: Locale } | null {
  const locale = q.get('locale');
  const profile = OPPONENT_PROFILES.find(p => p.slug === q.get('opponent'));
  if (!profile || (locale !== 'en' && locale !== 'es') ||
      q.size !== (q.has('format') ? 3 : 2) || (q.has('format') && q.get('format') !== 'square')) return null;
  return { profile, locale };
}
