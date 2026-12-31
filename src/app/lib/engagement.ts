import { SITE_ORIGIN } from './siteOrigin.ts';
import { canonicalPath } from './siteLanguages.ts';
import type { Game } from '../games/daily.ts';

const studioActions = ['studio_open', 'export_png', 'export_video', 'creator_preview', 'waitlist_open', 'waitlist_accepted'] as const;
export const actions = ['filter', 'compare', 'preview', 'copy_link', 'copy_image', 'download', 'share',
  'arrival', 'match_open', 'support_click', 'prompt_view', 'prompt_dismiss', 'prompt_click',
  'caption_copy', 'reddit_open', 'x_open', 'featured_open', 'reminder_open',
  'finding_view', 'finding_open', 'finding_arrival', 'story_open', ...studioActions] as const;
export const tournamentReports = ['speed', 'euros', 'champions-league', 'world-cup', 'pitch-maps', 'movement', 'availability',
  'chemistry', 'attacking-threat', 'finishing'] as const;
const comparisons = ['yamal-vs-messi', 'yamal-vs-ronaldo', 'yamal-vs-messi-vs-ronaldo', 'milestones'] as const;
const reports = ['playmaking', 'shooting', 'passing', 'defense', 'fouls-drawn', 'dribbles', 'coverage', ...tournamentReports] as const;
export const engagementSurfaces = [
  'big-games', 'opponents', 'matches', ...comparisons, 'top-right-lamine', ...reports, 'support', 'other',
  'chart-builder', 'young-stars', 'calendar', 'stat-cards', 'studio', 'progression', 'club', 'international', 'home', 'young-stars-club', 'honours',
] as const;

export function readEngagement(params: URLSearchParams) {
  const action = actions.find(a => a === params.get('action'));
  const surface = engagementSurfaces.find(s => s === params.get('surface'));
  if (surface !== 'studio' && studioActions.some(a => a === action)) return null;
  if ((action?.startsWith('finding_') || action === 'story_open') && !comparisons.some(c => c === surface)) return null;
  return action && surface && params.size === 2 ? { action, surface } : null;
}

// Only called after a constraint rejected the entire write. Never change the
// meaning of a count just because the production database is one release behind.
export function legacyEngagement(event: NonNullable<ReturnType<typeof readEngagement>>) {
  const { action, surface } = event;
  if (action === 'finding_open' || action === 'finding_view' || action === 'story_open') return null;
  if (action === 'finding_arrival') return { action: 'arrival', surface } as const;
  if (surface === 'milestones') return { action, surface: 'yamal-vs-messi-vs-ronaldo' } as const;
  if (tournamentReports.some(s => s === surface)) return { action, surface: 'other' } as const;
  return null;
}

export function engagementSurface(pathname: string) {
  const path = canonicalPath(pathname);
  if (path === '/on-off') return 'availability';
  if (path === '/matchday') return 'calendar';
  if (path === '/teammates') return 'chemistry';
  if (path === '/chance-creation') return 'playmaking';
  if (path === '/young-stars/club') return 'young-stars-club';
  if (path.startsWith('/yamal-vs-messi-vs-ronaldo/')) return 'milestones';
  const section = path.split('/')[1];
  if (!section) return 'home';
  return engagementSurfaces.find(name => name === section) ?? 'other';
}

export function arrivalAction(url: URL) {
  const params = url.searchParams;
  if (params.getAll('utm_source').length !== 1 || params.getAll('utm_medium').length !== 1) return null;
  const source = params.get('utm_source');
  const medium = params.get('utm_medium');
  if (source === 'statcard' && medium === 'share') {
    const finding = params.getAll('utm_content');
    if (finding.length === 1 && finding[0] === 'finding'
        && comparisons.some(c => c === engagementSurface(url.pathname))) return 'finding_arrival';
    return 'arrival';
  }
  if (source === 'calendar' && medium === 'reminder' && /^\/(calendar|matches)\/\d+$/.test(canonicalPath(url.pathname))) return 'reminder_open';
  return null;
}

export function isReportFilter(from: URL, to: URL) {
  return from.origin === to.origin && from.pathname === to.pathname && from.search !== to.search
    && (['/calendar', '/big-games/clutch'].includes(canonicalPath(from.pathname)) || reports.some(name => name === engagementSurface(from.pathname)));
}

export function allowsEngagement(origin: string, privacy: { doNotTrack?: string | null; globalPrivacyControl?: unknown }) {
  return origin === SITE_ORIGIN && privacy.doNotTrack !== '1' && privacy.globalPrivacyControl !== true;
}

type GameEvent = 'game_start' | 'game_complete' | 'game_return';
type EngagementListener = (action: typeof actions[number] | GameEvent, surface: typeof engagementSurfaces[number] | 'games', game?: Game) => void;
const listeners = new Set<EngagementListener>();

export function onEngagement(listener: EngagementListener) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

// Game milestones go only to an active, opted-in analytics session.
// Never submit individual guesses or create extra database writes per round.
export function trackGame(action: GameEvent, game: Game) {
  if (!allowsEngagement(window.location.origin, navigator) || window.location.pathname !== '/games') return;
  for (const listener of listeners) listener(action, 'games', game);
}

export function track(action: typeof actions[number]) {
  if (!allowsEngagement(window.location.origin, navigator)) return;
  const surface = engagementSurface(window.location.pathname);
  void fetch('/api/engagement?' + new URLSearchParams({ action, surface }), {
    method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'origin',
  }).catch(() => {});
  for (const listener of listeners) listener(action, window.location.pathname === '/games' ? 'games' : surface);
}

export function shareUrl(path: string, query: URLSearchParams) {
  const url = new URL(path, SITE_ORIGIN);
  url.search = query.toString();
  url.searchParams.set('utm_source', 'statcard');
  url.searchParams.set('utm_medium', 'share');
  return url.href;
}
