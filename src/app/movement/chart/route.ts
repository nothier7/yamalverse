import { ImageResponse } from 'next/og';
import { readMovementChart } from '../../lib/movement';
import { previewFonts } from '../../lib/previewFonts';
import { movementPoster } from './Poster';

function unavailable(status: number) {
  return new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function GET(request: Request) {
  const selection = readMovementChart(new URL(request.url));
  if (selection.status !== 200) return unavailable(selection.status);
  const { report, locale, square } = selection;
  try {
    const png = new ImageResponse(movementPoster(report, locale, square), {
      width: 1200, height: square ? 1200 : 630, fonts: await previewFonts,
    });
    return new Response(await png.arrayBuffer(), {
      headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=300, s-maxage=86400' },
    });
  } catch {
    return unavailable(503);
  }
}
