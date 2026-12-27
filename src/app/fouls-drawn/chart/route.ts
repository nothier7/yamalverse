import { statChart } from '../../lib/statChart';
import { pressureChart, pressureReport } from '../../lib/pressure';
import { getPerformanceLog } from '../../lib/queries/getMatchLog';
import { poster } from '../Poster';

export async function GET(request: Request) {
  return statChart(request, {
    maxLength: 200,
    load: getPerformanceLog,
    build: pressureReport,
    href: (locale, report) => pressureChart(locale, report.filters),
    poster,
  });
}
