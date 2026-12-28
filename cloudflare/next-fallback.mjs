import files from '../.open-next/graphic-files.json';
import app from '../.open-next/worker.js';

// Only Next's image renderers need these public PNGs and fonts in workerd.
// Prebuilt documents and graphics are served directly from the asset binding.
globalThis.__yvGraphicFiles = files;

export default app;
