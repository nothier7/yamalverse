import { ImageResponse } from 'next/og';
import { crestData } from '../../lib/crestData';
import { previewFonts } from '../../lib/previewFonts';
import { getRecord } from '../../lib/queries/getRecords';
import { worldCupRuns } from '../../lib/worldCup';
import { cupImageRun, cupImageSelection } from '../../lib/worldCupMetrics';
import { comparisonPoster, tournamentPoster } from './Poster';

function unavailable(status: number) {
  return new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function GET(request: Request) {
  const { search, searchParams } = new URL(request.url);
  const locale = searchParams.get('locale');
  const square = searchParams.get('format') === 'square';
  const year = searchParams.get('year');
  const custom = ['fixture', 'metric', 'compare'].some(k => searchParams.has(k));
  const keys = ['locale', 'year', 'format', 'fixture', 'metric', 'compare'];
  if (search.length > 132 || (locale !== 'en' && locale !== 'es') ||
      [...searchParams.keys()].some(k => !keys.includes(k) || searchParams.getAll(k).length !== 1) ||
      (searchParams.has('format') && !square) || ((square || year !== null) && !/^\d{4}$/.test(year ?? '')) ||
      (custom && (!searchParams.has('fixture') || !searchParams.has('metric')))) {
    return unavailable(400);
  }
  try {
    const [{ matches }, fonts] = await Promise.all([getRecord('world-cup'), previewFonts]);
    const runs = worldCupRuns(matches);
    const run = cupImageRun(runs, searchParams);
    if (!run) return unavailable(custom && !year && runs.length ? 400 : 404);
    const selection = custom ? cupImageSelection(run, searchParams) : null;
    if (custom && !selection) return unavailable(400);
    const crests = await Promise.all(['Spain', ...run.games.map(g => g.match.opponent)].map(crestData));
    const graphic = selection ? comparisonPoster(run, selection, locale, square, crests)
      : tournamentPoster(run, locale, square, crests);
    const image = new ImageResponse(graphic, {
      width: 1200, height: square ? 1200 : 630, fonts,
    });
    return new Response(await image.arrayBuffer(), {
      headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=60' },
    });
  } catch {
    return unavailable(503);
  }
}
