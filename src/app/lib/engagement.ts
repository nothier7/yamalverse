import { SITE_ORIGIN } from './siteOrigin.ts';
import { canonicalPath } from './siteLanguages.ts';

export const actions = ['filter', 'compare', 'preview', 'copy_link', 'copy_image', 'download', 'share',
  'arrival', 'match_open', 'support_click', 'prompt_view', 'prompt_dismiss', 'prompt_click',
  'caption_copy', 'reddit_open', 'x_open', 'featured_open', 'reminder_open'] as const;
export const tournamentReports = ['speed', 'euros', 'champions-league', 'world-cup'] as const;
const reports = ['playmaking', 'shooting', 'passing', 'defense', 'fouls-drawn', 'dribbles', 'coverage', ...tournamentReports] as const;
export const engagementSurfaces = [
  'big-games', 'opponents', 'matches', 'yamal-vs-messi', 'yamal-vs-ronaldo',
  'yamal-vs-messi-vs-ronaldo', 'milestones', 'top-right-lamine', ...reports, 'support', 'other',
  'chart-builder', 'young-stars', 'calendar', 'stat-cards', 'progression', 'club', 'international', 'home', 'young-stars-club', 'honours',
] as const;

export function readEngagement(params: URLSearchParams) {
  const action = actions.find(a => a === params.get('action'));
  const surface = engagementSurfaces.find(s => s === params.get('surface'));
  return action && surface && params.size === 2 ? { action, surface } : null;
}

export function engagementSurface(pathname: string) {
  const path = canonicalPath(pathname);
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
  if (source === 'statcard' && medium === 'share') return 'arrival';
  if (source === 'calendar' && medium === 'reminder' && /^\/(calendar|matches)\/\d+$/.test(canonicalPath(url.pathname))) return 'reminder_open';
  return null;
}

export function isReportFilter(from: URL, to: URL) {
  return from.origin === to.origin && from.pathname === to.pathname && from.search !== to.search
    && (canonicalPath(from.pathname) === '/calendar' || reports.some(name => name === engagementSurface(from.pathname)));
}

export function track(action: typeof actions[number]) {
  if (window.location.origin !== SITE_ORIGIN || navigator.doNotTrack === '1' || ('globalPrivacyControl' in navigator && navigator.globalPrivacyControl === true)) return;
  const surface = engagementSurface(window.location.pathname);
  void fetch('/api/engagement?' + new URLSearchParams({ action, surface }), {
    method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'origin',
  }).catch(() => {});
}

export function shareUrl(path: string, query: URLSearchParams) {
  const url = new URL(path, SITE_ORIGIN);
  url.search = query.toString();
  url.searchParams.set('utm_source', 'statcard');
  url.searchParams.set('utm_medium', 'share');
  return url.href;
}
