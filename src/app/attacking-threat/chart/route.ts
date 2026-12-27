import { ImageResponse } from 'next/og';
import { chartOptions, threatReport } from '../../lib/attackingThreat';
import { previewFonts } from '../../lib/previewFonts';
import { loadGames } from '../data';
import { poster } from './Poster';

function unavailable(status: number) {
  return new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function GET(request: Request) {
  const options = chartOptions(new URL(request.url));
  if (!options) return unavailable(400);
  const { query, locale, square } = options;
  try {
    const [games, fonts] = await Promise.all([loadGames(), previewFonts]);
    if (!games?.length) return unavailable(503);
    const report = threatReport(games, query);
    if (!report || (query.season && query.season !== report.filters.season)) return unavailable(404);
    const png = new ImageResponse(poster(report, locale, square), { width: 1200, height: square ? 1200 : 630, fonts });
    return new Response(await png.arrayBuffer(), {
      headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=60' },
    });
  } catch {
    return unavailable(503);
  }
}
