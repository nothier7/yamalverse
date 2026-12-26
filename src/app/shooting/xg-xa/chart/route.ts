import { ImageResponse } from 'next/og';
import { expectedImage, expectedReport } from '../../../lib/expectedReport';
import { previewFonts } from '../../../lib/previewFonts';
import { getShootingLog } from '../../../lib/queries/getMatchLog';
import { isSiteLanguage } from '../../../lib/siteLanguages';
import { poster } from '../Poster';

function unavailable(status: number) {
  return new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function GET(request: Request) {
  const { search, searchParams: params } = new URL(request.url);
  const locale = params.get('locale');
  if (search.length > 180 || !isSiteLanguage(locale)) return unavailable(400);
  try {
    const [rows, fonts] = await Promise.all([getShootingLog(), previewFonts]);
    if (!rows?.length) return unavailable(503);
    const report = expectedReport(rows, params);
    const canonical = new URL(expectedImage(locale, report.filters), request.url).searchParams;
    if (params.size !== canonical.size || Array.from(canonical).some(([k, v]) => params.get(k) !== v)) return unavailable(400);
    const image = new ImageResponse(poster(report, locale), { width: 1200, height: 630, fonts });
    return new Response(await image.arrayBuffer(), {
      headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=60' },
    });
  } catch {
    return unavailable(503);
  }
}
