import { ImageResponse } from 'next/og';
import { crestData } from '../../lib/crestData';
import { previewFonts } from '../../lib/previewFonts';
import { getRecord } from '../../lib/queries/getRecords';
import { worldCupRuns } from '../../lib/worldCup';
import { tournamentPoster } from './Poster';

function unavailable(status: number) {
  return new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function GET(request: Request) {
  const { search, searchParams } = new URL(request.url);
  const locale = searchParams.get('locale');
  const square = searchParams.get('format') === 'square';
  const year = searchParams.get('year');
  if (search.length > 64 || (locale !== 'en' && locale !== 'es') ||
      (square ? searchParams.size !== 3 || !year || !/^\d{4}$/.test(year) : searchParams.size !== 1)) {
    return unavailable(400);
  }
  try {
    const [{ matches }, fonts] = await Promise.all([getRecord('world-cup'), previewFonts]);
    const runs = worldCupRuns(matches);
    const run = year ? runs.find(r => r.year === year) : runs[0];
    if (!run) return unavailable(404);
    const crests = await Promise.all(['Spain', ...run.games.map(g => g.match.opponent)].map(crestData));
    const image = new ImageResponse(tournamentPoster(run, locale, square, crests), {
      width: 1200, height: square ? 1200 : 630, fonts,
    });
    return new Response(await image.arrayBuffer(), {
      headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=60' },
    });
  } catch {
    return unavailable(503);
  }
}
