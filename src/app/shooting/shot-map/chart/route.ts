import { ImageResponse } from 'next/og';
import { chartQuery, shotParams, shotReport } from '../../../lib/shotMap';
import { getMatchLog } from '../../../lib/queries/getMatchLog';
import { isSiteLanguage } from '../../../lib/siteLanguages';
import { previewFonts } from '../../../lib/previewFonts';
import { poster } from '../../../shot-map/Poster';

function unavailable(status: number) {
  return new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const locale = q.get('locale');
  const square = q.has('format');
  const query = chartQuery(q);
  if (!isSiteLanguage(locale) || !query) return unavailable(400);
  try {
    const [games, fonts] = await Promise.all([getMatchLog(), previewFonts]);
    if (!games?.length) return unavailable(503);
    const report = shotReport(games, query);
    const canonical = shotParams(report.filters);
    if (!report.covered || [...query].some(([key, value]) => canonical.get(key) !== value)) return unavailable(404);
    const png = new ImageResponse(poster(report, locale, square), { width: 1200, height: square ? 1200 : 630, fonts });
    return new Response(await png.arrayBuffer(), { headers: {
      'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=60',
    } });
  } catch {
    return unavailable(503);
  }
}
