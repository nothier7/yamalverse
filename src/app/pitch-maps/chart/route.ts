import { ImageResponse } from 'next/og';
import { previewFonts } from '../../lib/previewFonts';
import { isSiteLanguage } from '../../lib/siteLanguages';
import { chartRequest, chartResponse, unavailable } from '../../lib/chartCache';
import { pitchImage, pitchReport, readPitchQuery } from '../../lib/pitchMaps';
import { readGames } from '../data';
import { pitchPoster } from './Poster';

export async function GET(request: Request) {
  const url = chartRequest(request);
  if (!url) return unavailable(400);
  const { search, searchParams: query } = url;
  const options = readPitchQuery(query);
  if (search.length > 128 || !options || !isSiteLanguage(options.locale)) return unavailable(400);
  const { locale, square } = options;
  try {
    const [games, fonts] = await Promise.all([readGames(), previewFonts]);
    if (!games?.length) return unavailable(503);
    const report = pitchReport(games, query);
    if (!report || report.filters.competition !== query.get('competition') ||
        report.filters.period !== query.get('period') ||
        report.filters.fixture !== (Number(query.get('fixture')) || null)) return unavailable(404);
    return chartResponse(request, {
      href: pitchImage(locale, report.filters, square), report: games,
      render: () => new ImageResponse(pitchPoster(report, locale, square), {
        width: 1200, height: square ? 1200 : 630, fonts,
      }).arrayBuffer(),
    });
  } catch {
    return unavailable(503);
  }
}
