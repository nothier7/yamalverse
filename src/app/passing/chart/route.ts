import { statChart } from '../../lib/statChart';
import { getPassingLog } from '../../lib/queries/getMatchLog';
import { passingImage, passingReport } from '../../lib/passing';
import { passingPoster } from '../Poster';

export async function GET(request: Request) {
  return statChart(request, {
    maxLength: 160,
    load: getPassingLog,
    build: passingReport,
    href: (locale, report) => passingImage(locale, report.filters),
    poster: passingPoster,
  });
}
