import { ImageResponse } from 'next/og';
import { crestData } from '../../../lib/crestData';
import { compareOpponents, validComparisonPreview } from '../../../lib/opponentCompare';
import { previewFonts } from '../../../lib/previewFonts';
import { getRecordArchive } from '../../../lib/queries/getRecords';
import { rivalryPoster } from './Poster';

function unavailable(status: number) {
  return new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function GET(request: Request) {
  const { search, searchParams } = new URL(request.url);
  const locale = searchParams.get('locale');
  if (search.length > 180 || (locale !== 'es' && locale !== 'en') ||
    !searchParams.has('left') || !searchParams.has('right')) return unavailable(400);
  try {
    const report = compareOpponents(await getRecordArchive(), searchParams);
    if (!report) return unavailable(503);
    if (!validComparisonPreview(searchParams, report.filters, locale)) return unavailable(400);
    const [left, right, fonts] = await Promise.all([crestData(report.left.name), crestData(report.right.name), previewFonts]);
    const image = new ImageResponse(rivalryPoster(report, locale, [left, right]), { width: 1200, height: 630, fonts });
    return new Response(await image.arrayBuffer(), {
      headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=60' },
    });
  } catch {
    return unavailable(503);
  }
}
