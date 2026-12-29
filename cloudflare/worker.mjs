import charts from '../.open-next/charts.json';
import release from '../.open-next/release.json';
import manifest from '../.open-next/pages.json';
import { production as settings } from '../.open-next/cloudflare/next-env.mjs';
import { handle } from './public-cache.mjs';
import { productionDocument } from './production-document.mjs';

// Let the module loader initialize OpenNext once, only on a fallback. Do
// not keep a request's import promise or bindings in isolate-global state.
const app = {
  async fetch(request, env, ctx) {
    const { default: next } = await import('./next-fallback.mjs');
    return next.fetch(request, env, ctx);
  },
};

// A staging run must not inherit an earlier deployment's digest cache, or
// skip the real ESPN reads because the build finished moments ago.
export function createWorker(trial) {
  const build = trial ? release.id + '-' + trial : release.id;
  return {
    fetch(request, env, ctx) {
      const response = handle(request, env, ctx, app, charts, build, caches.default,
        { manifest, settings, requireLiveSchedule: Boolean(trial) });
      if (trial || env.YV_ENVIRONMENT !== 'production') return response;
      return response.then(page => productionDocument(request, page, build, settings.NEXT_PUBLIC_CF_WEB_ANALYTICS_TOKEN));
    },
  };
}

export default createWorker();
