import files from '../.open-next/graphic-files.json';
import charts from '../.open-next/charts.json';
import release from '../.open-next/release.json';
import { handle } from './public-cache.mjs';
import app from '../.open-next/worker.js';

// Workerd does not have a project directory. This contains public PNGs and
// fonts only, not the complete public directory or any server configuration.
globalThis.__yvGraphicFiles = files;
const worker = {
  fetch(request, env, ctx) {
    return handle(request, env, ctx, app, charts, release.id, caches.default);
  },
};

export default worker;
