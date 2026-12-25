import { SITE_ORIGIN } from './siteOrigin.ts';
import { englishPath } from './locale.ts';

const actions = ['filter', 'compare', 'preview', 'copy_link', 'copy_image', 'download', 'share',
  'arrival', 'match_open', 'support_click'] as const;
const surfaces = ['big-games', 'opponents', 'matches', 'yamal-vs-messi', 'top-right-lamine', 'support', 'other'] as const;

export function readEngagement(params: URLSearchParams) {
  const action = actions.find(a => a === params.get('action'));
  const surface = surfaces.find(s => s === params.get('surface'));
  return action && surface && params.size === 2 ? { action, surface } : null;
}

export function engagementSurface(pathname: string) {
  const section = (englishPath(pathname) ?? pathname).split('/')[1];
  return surfaces.find(name => name === section) ?? 'other';
}

export function track(action: typeof actions[number]) {
  if (window.location.origin !== SITE_ORIGIN || navigator.doNotTrack === '1') return;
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
