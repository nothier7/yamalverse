import { ImageResponse } from 'next/og';
import { chartRequest, chartResponse, unavailable } from '../../../lib/chartCache';
import { foulMap } from '../../../lib/foulMap';
import { foulMapChart, matchesFoulChart, readFoulSelection } from '../../../lib/foulShare';
import { foulMapSummary } from '../../../lib/foulShareReport';
import { pressureReport } from '../../../lib/pressure';
import { previewFonts } from '../../../lib/previewFonts';
import { getPerformanceLog } from '../../../lib/queries/getMatchLog';
import { isSiteLanguage } from '../../../lib/siteLanguages';
import { mapPoster } from './Poster';

export async function GET(request: Request) {
  const url = chartRequest(request);
  const locale = url?.searchParams.get('locale');
  if (!url || !isSiteLanguage(locale) || url.search.length > 200) return unavailable(400);
  try {
    const [matches, fonts] = await Promise.all([getPerformanceLog(), previewFonts]);
    if (!matches?.length) return unavailable(503);
    const { filters } = pressureReport(matches, url.searchParams);
    const selection = readFoulSelection(url.searchParams, filters);
    if (!matchesFoulChart(url.searchParams, locale, selection)) return unavailable(400);
    const map = foulMap(matches, filters);
    const report = foulMapSummary(map, selection, locale);
    if (!report.total) return unavailable(404);
    return chartResponse(request, {
      href: foulMapChart(locale, selection), report: map,
      render: () => new ImageResponse(mapPoster(report, locale), { width: 1200, height: 630, fonts }).arrayBuffer(),
    });
  } catch {
    return unavailable(503);
  }
}
