import { onOffQuery, onOffReport, onOffParams } from '../../lib/onOff';
import { reportChart } from '../../lib/reportChart';
import { poster } from './Poster';

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  return reportChart(q, onOffQuery(q), (games, filters, locale, square) => {
    const report = onOffReport(games, filters);
    const canonical = onOffParams(report.filters);
    if (!report.visible.length || [...filters].some(([key, value]) => canonical.get(key) !== value)) return null;
    return poster(report, locale, square);
  });
}
