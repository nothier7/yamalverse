import { ImageResponse } from 'next/og';
import { chartRequest, chartResponse, unavailable } from '../../../lib/chartCache';
import { shotImage, chartQuery, shotParams, shotReport } from '../../../lib/shotMap';
import { getMatchLog } from '../../../lib/queries/getMatchLog';
import { isSiteLanguage } from '../../../lib/siteLanguages';
import { previewFonts } from '../../../lib/previewFonts';
import { poster } from '../../../shot-map/Poster';
import { readShotPoster } from '../../../lib/shotPosterArchive';

export async function GET(request: Request) {
  const q = chartRequest(request)?.searchParams;
  if (!q) return unavailable(400);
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
    return chartResponse(request, {
      href: shotImage(locale, report.filters, square), report,
      render: async () => {
        if (process.env.VERCEL_ENV === 'production' && process.env.NEXT_PUBLIC_HOSTING_PLATFORM !== 'cloudflare') {
          const png = await readShotPoster(report, locale, square);
          if (png) return new Uint8Array(png).buffer;
        }
        return new ImageResponse(poster(report, locale, square), {
          width: 1200, height: square ? 1200 : 630, fonts,
        }).arrayBuffer();
      },
    });
  } catch {
    return unavailable(503);
  }
}
