import { createWorker } from './worker.mjs';
import { rehearsal } from './staging-guard.mjs';
import { homeProfile } from './home-profile.mjs';
import manifest from '../.open-next/pages.json';
import { production as settings } from '../.open-next/cloudflare/next-env.mjs';

const staging = {
  fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/_yv-profile/')) {
      return rehearsal(request, env, ctx, createWorker(env.YV_PREVIEW_UNTIL));
    }
    return rehearsal(request, env, ctx, {
      fetch(clean, bindings) {
        if (clean.method !== 'GET' || url.search) return new Response(null, { status: 404 });
        return homeProfile(url.pathname.slice('/_yv-profile/'.length), {
          settings, manifest,
          asset: () => bindings.ASSETS.fetch(new Request(new URL('/_yv-pages/index.html.gz', clean.url))),
        });
      },
    });
  },
};
export default staging;
