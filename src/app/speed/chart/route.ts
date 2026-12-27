import { ImageResponse } from 'next/og';
import { crestData } from '../../lib/crestData';
import { previewFonts } from '../../lib/previewFonts';
import { getMatchLog } from '../../lib/queries/getMatchLog';
import { isSiteLanguage } from '../../lib/siteLanguages';
import { speedParams, speedReport } from '../../lib/speed';
import { speedPoster } from './Poster';

function unavailable(status: number) {
  return new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function GET(request: Request) {
  const { search, searchParams: query } = new URL(request.url);
  const locale = query.get('locale');
  const square = query.get('format') === 'square';
  if (search.length > 128 || !isSiteLanguage(locale)
    || query.getAll('locale').length !== 1 || query.getAll('format').length !== Number(square)) return unavailable(400);
  query.delete('locale');
  query.delete('format');
  try {
    const [fixtures, fonts] = await Promise.all([getMatchLog(), previewFonts]);
    if (!fixtures?.length) return unavailable(503);
    const report = speedReport(fixtures, query);
    if (!report) return unavailable(404);
    const expected = speedParams(report.filters);
    if (query.size !== expected.size || [...expected].some(([key, value]) => query.get(key) !== value)) return unavailable(400);
    const crest = await crestData(report.ranked[0].opponent);
    const image = new ImageResponse(speedPoster(report, locale, square, crest), {
      width: 1200, height: square ? 1200 : 630, fonts,
    });
    return new Response(await image.arrayBuffer(), {
      headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=60' },
    });
  } catch {
    return unavailable(503);
  }
}
