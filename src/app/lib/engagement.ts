import { SITE_ORIGIN } from './siteOrigin.ts';
import { canonicalPath } from './siteLanguages.ts';

export const actions = ['filter', 'compare', 'preview', 'copy_link', 'copy_image', 'download', 'share',
  'arrival', 'match_open', 'support_click', 'prompt_view', 'prompt_dismiss', 'prompt_click'] as const;
const reports = ['playmaking', 'shooting', 'passing', 'defense', 'fouls-drawn', 'dribbles', 'coverage'] as const;
export const engagementSurfaces = [
  'big-games', 'opponents', 'matches', 'yamal-vs-messi', 'yamal-vs-ronaldo',
  'yamal-vs-messi-vs-ronaldo', 'top-right-lamine', ...reports, 'support', 'other',
  'chart-builder', 'young-stars', 'calendar', 'stat-cards', 'progression', 'club', 'international', 'home',
] as const;

export function readEngagement(params: URLSearchParams) {
  const action = actions.find(a => a === params.get('action'));
  const surface = engagementSurfaces.find(s => s === params.get('surface'));
  return action && surface && params.size === 2 ? { action, surface } : null;
}

export function engagementSurface(pathname: string) {
  const section = canonicalPath(pathname).split('/')[1];
  if (!section) return 'home';
  return engagementSurfaces.find(name => name === section) ?? 'other';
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
