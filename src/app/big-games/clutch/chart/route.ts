import { impactImage, impactQuery, clutchReport, impactParams } from '../../../lib/clutch';
import { reportChart } from '../../../lib/reportChart';
import { poster } from './Poster';

export async function GET(request: Request) {
  return reportChart(request, impactQuery, (games, filters, locale, square) => {
    const report = clutchReport(games, filters);
    const canonical = impactParams(report.filters);
    if (!report.covered || [...filters].some(([key, value]) => canonical.get(key) !== value)) return null;
    return { href: impactImage(locale, report.filters, square), report, poster: () => poster(report, locale, square) };
  });
}
