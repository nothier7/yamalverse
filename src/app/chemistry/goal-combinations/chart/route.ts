import { comboQuery, comboReport, comboParams } from '../../../lib/goalCombinations';
import { reportChart } from '../../../lib/reportChart';
import { poster } from './Poster';

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const query = comboQuery(q);
  return reportChart(q, query, (games, filters, locale, square) => {
    const report = comboReport(games, filters);
    const canonical = comboParams(report.filters);
    if (!report.covered || [...filters].some(([key, value]) => canonical.get(key) !== value)) return null;
    return poster(report, locale, square);
  });
}
