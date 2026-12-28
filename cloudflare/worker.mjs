import files from '../.open-next/graphic-files.json';
import charts from '../.open-next/charts.json';
import release from '../.open-next/release.json';
import manifest from '../.open-next/pages.json';
import { production as settings } from '../.open-next/cloudflare/next-env.mjs';
import { handle } from './public-cache.mjs';
import app from '../.open-next/worker.js';

// Workerd does not have a project directory. This contains public PNGs and
// fonts only, not the complete public directory or any server configuration.
globalThis.__yvGraphicFiles = files;
// A staging run must not inherit an earlier deployment's digest cache, or
// skip the real ESPN reads because the build finished moments ago.
export function createWorker(trial) {
  const build = trial ? release.id + '-' + trial : release.id;
  return {
    fetch(request, env, ctx) {
      return handle(request, env, ctx, app, charts, build, caches.default,
        { manifest, settings, requireLiveSchedule: Boolean(trial) });
    },
  };
}

export default createWorker();
