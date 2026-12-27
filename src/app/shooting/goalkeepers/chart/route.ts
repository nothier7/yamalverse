import { keeperImage, keeperQuery, keeperReport, keeperParams } from '../../../lib/goalkeepers';
import { reportChart } from '../../../lib/reportChart';
import { poster } from '../Poster';

export async function GET(request: Request) {
  return reportChart(request, keeperQuery, (games, filters, locale, square) => {
    const report = keeperReport(games, filters);
    const canonical = keeperParams(report.filters);
    if (!report.summary.total || [...filters].some(([key, value]) => canonical.get(key) !== value)) return null;
    return { href: keeperImage(locale, report.filters, square), report, poster: () => poster(report, locale, square) };
  });
}
