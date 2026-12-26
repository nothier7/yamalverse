import { ImageResponse } from 'next/og';
import { buildChart, chartArchive, chartQuery, readChart } from '../../lib/chartBuilder';
import { previewFonts } from '../../lib/previewFonts';
import { readMatches } from '../../matches/readView';
import { chartPoster } from '../Poster';

function unavailable(status: number) {
  return new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function GET(request: Request) {
  const { search, searchParams: params } = new URL(request.url);
  if (search.length > 160 || params.size !== 7) return unavailable(400);
  try {
    const [archive, fonts] = await Promise.all([readMatches(), previewFonts]);
    if (!archive?.length) return unavailable(503);
    const rows = chartArchive(archive);
    const selection = readChart(Object.fromEntries(params), rows);
    const expected = chartQuery(selection);
    if (Array.from(expected).some(([key, value]) => params.get(key) !== value)) return unavailable(400);
    const chart = buildChart(rows, selection);
    if (!chart.hasData) return unavailable(404);
    const response = new ImageResponse(chartPoster(chart), { width: 1200, height: 630, fonts });
    return new Response(await response.arrayBuffer(), {
      headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=60' },
    });
  } catch {
    return unavailable(503);
  }
}
