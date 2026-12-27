import { ImageResponse } from 'next/og';
import { getShootingLog } from '../../lib/queries/getMatchLog';
import { finishImage, finishingReport } from '../../lib/finishing';
import { isSiteLanguage } from '../../lib/siteLanguages';
import { previewFonts } from '../../lib/previewFonts';
import { poster } from './Poster';

function unavailable(status: number) {
  return new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function GET(request: Request) {
  const { search, searchParams: params } = new URL(request.url);
  const locale = params.get('locale');
  const square = params.get('format') === 'square';
  if (search.length > 128 || !isSiteLanguage(locale)) return unavailable(400);
  try {
    const [rows, fonts] = await Promise.all([getShootingLog(), previewFonts]);
    if (!rows?.length) return unavailable(503);
    const report = finishingReport(rows, params);
    const canonical = new URL(finishImage(locale, report.filters, square), request.url).searchParams;
    if (params.size !== canonical.size || Array.from(canonical).some(([k, v]) => params.get(k) !== v)) return unavailable(400);
    if (!report.summary) return unavailable(404);
    const image = new ImageResponse(poster(report, locale, square), { width: 1200, height: square ? 1200 : 630, fonts });
    return new Response(await image.arrayBuffer(), {
      headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=60' },
    });
  } catch {
    return unavailable(503);
  }
}
