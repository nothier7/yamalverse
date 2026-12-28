import { SITE_ORIGIN } from './siteOrigin.ts';

export const BEACON_SRC = 'https://static.cloudflareinsights.com/beacon.min.js';

export function cloudflareBeacon({ origin, token, scripts }: {
  origin: string;
  token: string | undefined;
  scripts: Iterable<Pick<HTMLScriptElement, 'src' | 'dataset'>>;
}) {
  if (origin !== SITE_ORIGIN || !token?.trim()) return null;
  for (const script of scripts) {
    if (script.dataset.cfBeacon !== undefined || script.src.startsWith(BEACON_SRC)) return null;
  }
  return JSON.stringify({ token: token.trim() });
}
