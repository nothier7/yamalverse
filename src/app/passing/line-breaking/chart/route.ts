import { chartQuery, lineReport, lineParams } from '../../../lib/lineBreaking';
import { reportChart } from '../../../lib/reportChart';
import { poster } from '../Poster';

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const query = chartQuery(q);
  return reportChart(q, query, (games, filters, locale, square) => {
    const report = lineReport(games, filters);
    const canonical = lineParams(report.filters);
    if (!report.summary.covered || [...filters].some(([key, value]) => canonical.get(key) !== value)) return null;
    return poster(report, locale, square);
  });
}
