import { ImageResponse } from 'next/og';
import { previewFonts } from '../../lib/previewFonts';
import { isSiteLanguage } from '../../lib/siteLanguages';
import { pitchReport, readPitchQuery } from '../../lib/pitchMaps';
import { readGames } from '../data';
import { pitchPoster } from './Poster';

function unavailable(status: number) {
  return new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function GET(request: Request) {
  const { search, searchParams: query } = new URL(request.url);
  const options = readPitchQuery(query);
  if (search.length > 128 || !options || !isSiteLanguage(options.locale)) return unavailable(400);
  try {
    const [games, fonts] = await Promise.all([readGames(), previewFonts]);
    if (!games?.length) return unavailable(503);
    const report = pitchReport(games, query);
    if (!report || report.filters.competition !== query.get('competition') ||
        report.filters.period !== query.get('period') ||
        report.filters.fixture !== (Number(query.get('fixture')) || null)) return unavailable(404);
    const image = new ImageResponse(pitchPoster(report, options.locale, options.square), {
      width: 1200, height: options.square ? 1200 : 630, fonts,
    });
    return new Response(await image.arrayBuffer(), {
      headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=60' },
    });
  } catch {
    return unavailable(503);
  }
}
