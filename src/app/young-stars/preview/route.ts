import { ImageResponse } from 'next/og';
import { previewFonts } from '../../lib/previewFonts';
import { readStarSelection, starQuery } from '../../lib/youngStars';
import { youngStarsPoster } from './Poster';

function unavailable(status: number) {
  return new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function GET(request: Request) {
  const { search, searchParams } = new URL(request.url);
  if (search.length > 80) return unavailable(400);
  const selection = readStarSelection(Object.fromEntries(searchParams));
  const expected = starQuery(selection);
  if (searchParams.size !== expected.size || Array.from(expected).some(([key, value]) => searchParams.get(key) !== value)) {
    return unavailable(400);
  }

  try {
    const image = new ImageResponse(youngStarsPoster(selection), {
      width: 1200, height: 630, fonts: await previewFonts,
    });
    return new Response(await image.arrayBuffer(), {
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=300, s-maxage=86400, stale-while-revalidate=3600',
      },
    });
  } catch {
    return unavailable(503);
  }
}
