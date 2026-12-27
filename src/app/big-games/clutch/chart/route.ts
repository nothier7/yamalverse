import { impactQuery, clutchReport, impactParams } from '../../../lib/clutch';
import { reportChart } from '../../../lib/reportChart';
import { poster } from './Poster';

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  return reportChart(q, impactQuery(q), (games, filters, locale, square) => {
    const report = clutchReport(games, filters);
    const canonical = impactParams(report.filters);
    if (!report.covered || [...filters].some(([key, value]) => canonical.get(key) !== value)) return null;
    return poster(report, locale, square);
  });
}
