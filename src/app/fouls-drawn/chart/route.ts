import { ImageResponse } from 'next/og';
import { isSiteLanguage } from '../../lib/siteLanguages';
import { pressureChart, pressureReport } from '../../lib/pressure';
import { previewFonts } from '../../lib/previewFonts';
import { getPerformanceLog } from '../../lib/queries/getMatchLog';
import { poster } from '../Poster';

function unavailable(status: number) {
  return new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function GET(request: Request) {
  const { search, searchParams } = new URL(request.url);
  const locale = searchParams.get('locale');
  if (search.length > 200 || !isSiteLanguage(locale)) return unavailable(400);
  try {
    const [rows, fonts] = await Promise.all([getPerformanceLog(), previewFonts]);
    if (!rows) return unavailable(503);
    const report = pressureReport(rows, searchParams);
    const expected = new URL(pressureChart(locale, report.filters), request.url).searchParams;
    if (searchParams.size !== expected.size ||
      Array.from(expected).some(([k, value]) => searchParams.get(k) !== value)) return unavailable(400);
    const response = new ImageResponse(poster(report, locale), { width: 1200, height: 630, fonts });
    return new Response(await response.arrayBuffer(), {
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=60',
      },
    });
  } catch {
    return unavailable(503);
  }
}
