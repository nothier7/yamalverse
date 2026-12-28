import { buildChanceCreationReport, chanceCreationParams } from '../../lib/chanceCreation';
import { canShareChances, chanceChartQuery, chanceImage } from '../../lib/chanceShare';
import { reportChart } from '../../lib/reportChart';
import { getPerformanceLog, getShootingLog } from '../../lib/queries/getMatchLog';
import { chancePoster } from './Poster';

export function GET(request: Request) {
  const view = new URL(request.url).searchParams.get('view');
  return reportChart(request, chanceChartQuery, (matches, query, locale, square) => {
    const report = buildChanceCreationReport(matches, Object.fromEntries(query));
    const canonical = chanceCreationParams(report.filters);
    if (!canShareChances(report) || [...query].some(([key, value]) => canonical.get(key) !== value)) return null;
    return { href: chanceImage(locale, report.filters, square), report, poster: () => chancePoster(report, locale, square) };
  }, view === 'big' ? getPerformanceLog : view === 'expected' ? getShootingLog : undefined);
}
