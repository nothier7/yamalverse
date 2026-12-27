import { ImageResponse } from 'next/og';
import { crestData } from '../../lib/crestData';
import { previewFonts } from '../../lib/previewFonts';
import { getRecord } from '../../lib/queries/getRecords';
import { uefaRuns } from '../../lib/uefaRuns';
import { readChartQuery, timelineSelection } from '../../lib/uefaTimeline';
import { uefaPoster } from './Poster';

function unavailable(status: number) {
  return new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function GET(request: Request) {
  const { search, searchParams } = new URL(request.url);
  const input = search.length <= 120 && readChartQuery(searchParams);
  if (!input) return unavailable(400);
  const { tournament, fixture, locale, square } = input;
  try {
    const [{ matches }, fonts] = await Promise.all([getRecord(tournament), previewFonts]);
    const selection = timelineSelection(uefaRuns(tournament, matches), searchParams);
    if (!selection || (fixture && String(selection.game.match.id) !== fixture)) return unavailable(404);
    const crests = await Promise.all(selection.run.games.map(g => crestData(g.match.opponent)));
    const image = new ImageResponse(uefaPoster(selection, locale, square, crests), {
      width: 1200, height: square ? 1200 : 630, fonts,
    });
    return new Response(await image.arrayBuffer(), {
      headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=60' },
    });
  } catch {
    return unavailable(503);
  }
}
