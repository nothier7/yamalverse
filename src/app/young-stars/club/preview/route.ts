import { ImageResponse } from 'next/og';
import { previewFonts } from '../../../lib/previewFonts';
import { clubPreview, clubReport } from '../../../lib/youngClub';
import { getClubLineup } from '../data';
import { clubPoster } from './Poster';

function unavailable(status: number) {
  return new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function GET(request: Request) {
  const { search, searchParams } = new URL(request.url);
  if (search.length > 80 || searchParams.size < 2 || searchParams.size > 3) return unavailable(400);
  try {
    const [lineup, fonts] = await Promise.all([getClubLineup(), previewFonts]);
    if (!lineup) return unavailable(503);
    const selection = clubPreview(searchParams, lineup);
    if (!selection) return unavailable(400);
    const image = new ImageResponse(clubPoster(clubReport(lineup, selection)), { width: 1200, height: 630, fonts });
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
