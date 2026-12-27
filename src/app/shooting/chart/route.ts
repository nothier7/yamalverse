import { statChart } from '../../lib/statChart';
import { getShootingLog } from '../../lib/queries/getMatchLog';
import { chartHref, shootingReport } from '../../lib/shooting';
import { shootingPoster } from '../Poster';

export async function GET(request: Request) {
  return statChart(request, {
    maxLength: 160,
    load: getShootingLog,
    build: shootingReport,
    href: (locale, report) => chartHref(locale, report.filters),
    poster: shootingPoster,
  });
}
