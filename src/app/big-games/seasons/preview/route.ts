import { ImageResponse } from 'next/og';
import { previewFonts } from '../../../lib/previewFonts';
import { readSeasonPreview } from '../../../lib/bigGameSeasons';
import { SITE_ORIGIN } from '../../../lib/siteOrigin';
import { getBigGameReport } from '../../report';
import { seasonPresentation } from '../../seasonText';
import { seasonPoster } from '../../SeasonPoster';

const invalid = () => new Response(null, { status: 400, headers: { 'Cache-Control': 'no-store' } });
const fallback = () => new Response(null, {
  status: 307, headers: { Location: SITE_ORIGIN + '/og-image.jpeg', 'Cache-Control': 'no-store' },
});

export async function GET(request: Request) {
  const { search, searchParams } = new URL(request.url);
  const params = search.length <= 1024 && readSeasonPreview(searchParams);
  if (!params) return invalid();
  const { filters, locale } = params;
  try {
    const [report, fonts] = await Promise.all([getBigGameReport(filters.toString(), locale), previewFonts]);
    if (!report) return fallback();
    const model = report.comparison;
    if (!model?.expanded || !model.comparable) return invalid();
    const canonical = new URL(model.image, SITE_ORIGIN).searchParams;
    if (canonical.size !== searchParams.size || [...canonical].some(([k, v]) => searchParams.get(k) !== v)) return invalid();
    const image = new ImageResponse(seasonPoster(seasonPresentation(model, locale)), { width: 1200, height: 630, fonts });
    return new Response(await image.arrayBuffer(), {
      headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=60' },
    });
  } catch {
    return fallback();
  }
}
