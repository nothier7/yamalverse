import { keeperQuery, keeperReport, keeperParams } from '../../../lib/goalkeepers';
import { reportChart } from '../../../lib/reportChart';
import { poster } from '../Poster';

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const query = keeperQuery(q);
  return reportChart(q, query, (games, filters, locale, square) => {
    const report = keeperReport(games, filters);
    const canonical = keeperParams(report.filters);
    if (!report.summary.total || [...filters].some(([key, value]) => canonical.get(key) !== value)) return null;
    return poster(report, locale, square);
  });
}
