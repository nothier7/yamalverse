import { chartRequest, chartResponse, unavailable } from '../../lib/chartCache';
import { ImageResponse } from 'next/og';
import { crestData } from '../../lib/crestData';
import { previewFonts } from '../../lib/previewFonts';
import { getMatchLog } from '../../lib/queries/getMatchLog';
import { isSiteLanguage } from '../../lib/siteLanguages';
import { speedImage, speedParams, speedReport } from '../../lib/speed';
import { speedPoster } from './Poster';

export async function GET(request: Request) {
  const url = chartRequest(request);
  if (!url) return unavailable(400);
  const { search, searchParams: query } = url;
  const locale = query.get('locale');
  const square = query.get('format') === 'square';
  if (search.length > 128 || !isSiteLanguage(locale)
    || query.getAll('locale').length !== 1 || query.getAll('format').length !== Number(square)) return unavailable(400);
  query.delete('locale');
  query.delete('format');
  try {
    const [fixtures, fonts] = await Promise.all([getMatchLog(), previewFonts]);
    if (!fixtures?.length) return unavailable(503);
    const report = speedReport(fixtures, query);
    if (!report) return unavailable(404);
    const expected = speedParams(report.filters);
    if (query.size !== expected.size || [...expected].some(([key, value]) => query.get(key) !== value)) return unavailable(400);
    return chartResponse(request, {
      href: speedImage(locale, report.filters, square), report,
      render: async () => new ImageResponse(speedPoster(report, locale, square, await crestData(report.ranked[0].opponent)), {
        width: 1200, height: square ? 1200 : 630, fonts,
      }).arrayBuffer(),
    });
  } catch {
    return unavailable(503);
  }
}
