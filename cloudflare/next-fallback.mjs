import files from '../.open-next/graphic-files.txt';
import app from '../.open-next/worker.js';
import { readGraphicFiles } from './graphic-files.mjs';

// Only Next's image renderers need these public PNGs and fonts in workerd.
// Prebuilt documents and graphics are served directly from the asset binding.
// Wrangler packages .txt separately, so its 2.5 MB of base64 is not JS
// source. This module runs once on first fallback, not at Worker startup.
globalThis.__yvGraphicFiles = readGraphicFiles(files);

export default app;
