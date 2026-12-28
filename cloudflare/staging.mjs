import { createWorker } from './worker.mjs';
import { rehearsal } from './staging-guard.mjs';
import { homeProfile } from './home-profile.mjs';
import { refreshHome } from './home.mjs';
import release from '../.open-next/release.json';
import manifest from '../.open-next/pages.json';
import { production as settings } from '../.open-next/cloudflare/next-env.mjs';

const staging = {
  fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/_yv-profile/')) {
      return rehearsal(request, env, ctx, createWorker(env.YV_PREVIEW_UNTIL));
    }
    return rehearsal(request, env, ctx, {
      async fetch(clean, bindings) {
        if (clean.method !== 'GET' || url.search) return new Response(null, { status: 404 });
        if (url.pathname === '/_yv-profile/refresh') {
          const prefix = url.origin + '/_yv-cache/' + release.id + '-' + env.YV_PREVIEW_UNTIL;
          try {
            const headers = new Headers();
            const matches = await refreshHome({ settings, manifest, cache: caches.default,
              recordSchedule: mode => headers.set('x-yv-schedule-check', mode),
              cacheKey: path => new Request(prefix + path) });
            return new Response(null, { status: matches ? 204 : 409, headers });
          } catch {
            return new Response(null, { status: 502 });
          }
        }
        return homeProfile(url.pathname.slice('/_yv-profile/'.length), {
          settings, manifest,
          asset: () => bindings.ASSETS.fetch(new Request(new URL('/_yv-pages/index.html.gz', clean.url))),
        });
      },
    });
  },
};
export default staging;
