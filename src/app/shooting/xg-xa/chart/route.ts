import { statChart } from '../../../lib/statChart';
import { expectedImage, expectedReport } from '../../../lib/expectedReport';
import { getShootingLog } from '../../../lib/queries/getMatchLog';
import { poster } from '../Poster';

export async function GET(request: Request) {
  return statChart(request, {
    maxLength: 180,
    load: getShootingLog,
    build: expectedReport,
    href: (locale, report) => expectedImage(locale, report.filters),
    poster,
  });
}
