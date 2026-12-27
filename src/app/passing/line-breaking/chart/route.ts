import { lineImage, chartQuery, lineReport, lineParams } from '../../../lib/lineBreaking';
import { reportChart } from '../../../lib/reportChart';
import { poster } from '../Poster';

export async function GET(request: Request) {
  return reportChart(request, chartQuery, (games, filters, locale, square) => {
    const report = lineReport(games, filters);
    const canonical = lineParams(report.filters);
    if (!report.summary.covered || [...filters].some(([key, value]) => canonical.get(key) !== value)) return null;
    return { href: lineImage(locale, report.filters, square), report, poster: () => poster(report, locale, square) };
  });
}
