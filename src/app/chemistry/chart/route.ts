import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { readChemistryChart } from '../../lib/chemistry';
import { chemistryArchive } from '../../lib/chemistryData';
import { previewFonts } from '../../lib/previewFonts';
import { poster } from './Poster';

// Players such as Gündoğan and Szczęsny require the extended Latin subset.
const fonts = Promise.all([previewFonts, readFile(join(process.cwd(),
  'node_modules/@fontsource/geist/files/geist-latin-ext-800-normal.woff'))])
  .then(([base, data]) => [...(base ?? []), { name: 'GeistExt', weight: 800 as const, data }]);

export async function GET(request: Request) {
  const parsed = readChemistryChart(chemistryArchive, new URL(request.url));
  if (parsed.status !== 200) return new Response(null, { status: parsed.status, headers: { 'Cache-Control': 'no-store' } });
  const { report, locale, square } = parsed;
  const image = new ImageResponse(poster(report, locale, square), {
    width: 1200, height: square ? 1200 : 630, fonts: await fonts,
  });
  return new Response(await image.arrayBuffer(), {
    headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=300, s-maxage=86400' },
  });
}
