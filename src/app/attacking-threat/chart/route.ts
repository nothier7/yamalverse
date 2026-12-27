import { chartRequest, chartResponse, unavailable } from '../../lib/chartCache';
import { ImageResponse } from 'next/og';
import { threatImage, chartOptions, threatReport } from '../../lib/attackingThreat';
import { previewFonts } from '../../lib/previewFonts';
import { loadGames } from '../data';
import { poster } from './Poster';

export async function GET(request: Request) {
  const url = chartRequest(request);
  if (!url) return unavailable(400);
  const options = chartOptions(url);
  if (!options) return unavailable(400);
  const { query, locale, square } = options;
  try {
    const [games, fonts] = await Promise.all([loadGames(), previewFonts]);
    if (!games?.length) return unavailable(503);
    const report = threatReport(games, query);
    if (!report || (query.season && query.season !== report.filters.season)) return unavailable(404);
    return chartResponse(request, {
      href: threatImage(locale, report.filters, square), report,
      render: () => new ImageResponse(poster(report, locale, square), {
        width: 1200, height: square ? 1200 : 630, fonts,
      }).arrayBuffer(),
    });
  } catch {
    return unavailable(503);
  }
}
