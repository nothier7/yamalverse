import { graphicFile } from './graphicFile.ts';

async function font(weight: 500 | 800) {
  const data = await graphicFile(`node_modules/@fontsource/geist/files/geist-latin-${weight}-normal.woff`);
  return { name: 'Geist', weight, data };
}

export const previewFonts = Promise.all([font(500), font(800)]).catch(() => undefined);

// Names including Gündoğan and Szczęsny also need the extended subset.
export const reportFonts = Promise.all([previewFonts,
  graphicFile('node_modules/@fontsource/geist/files/geist-latin-ext-800-normal.woff')])
  .then(([base, data]) => [...(base ?? []), { name: 'GeistExt', weight: 800 as const, data }])
  .catch(() => previewFonts);
