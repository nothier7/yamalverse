import { ImageResponse } from 'next/og';
import { isSiteLanguage } from '../../lib/siteLanguages';
import { getPassingLog } from '../../lib/queries/getMatchLog';
import { previewFonts } from '../../lib/previewFonts';
import { passingImage, passingReport } from '../../lib/passing';
import { passingPoster } from '../Poster';

function unavailable(status: number) {
  return new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function GET(request: Request) {
  const { search, searchParams: params } = new URL(request.url);
  const locale = params.get('locale');
  if (search.length > 160 || !isSiteLanguage(locale)) return unavailable(400);
  try {
    const [rows, fonts] = await Promise.all([getPassingLog(), previewFonts]);
    if (!rows?.length) return unavailable(503);
    const report = passingReport(rows, params);
    const expected = new URL(passingImage(locale, report.filters), request.url).searchParams;
    if (params.size !== expected.size || Array.from(expected).some(([k, v]) => params.get(k) !== v)) return unavailable(400);
    const response = new ImageResponse(passingPoster(report, locale), { width: 1200, height: 630, fonts });
    return new Response(await response.arrayBuffer(), {
      headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=60' },
    });
  } catch {
    return unavailable(503);
  }
}
