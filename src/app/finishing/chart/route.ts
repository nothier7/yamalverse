import { statChart } from '../../lib/statChart';
import { getShootingLog } from '../../lib/queries/getMatchLog';
import { finishImage, finishingReport } from '../../lib/finishing';
import { poster } from './Poster';

export async function GET(request: Request) {
  return statChart(request, {
    maxLength: 128,
    load: getShootingLog,
    build: finishingReport,
    href: (locale, report, square) => finishImage(locale, report.filters, square),
    available: report => !!report.summary,
    poster,
  });
}
