import { statChart } from '../../lib/statChart';
import { rankingSnapshots } from '../../big-games/rankingSnapshots';
import { getPerformanceLog } from '../../lib/queries/getMatchLog';
import { chartHref, playmakingReport } from '../../lib/playmaking';
import { playPoster } from '../Poster';

export async function GET(request: Request) {
  return statChart(request, {
    maxLength: 160,
    load: getPerformanceLog,
    build: (rows, params) => playmakingReport(rows, params, rankingSnapshots),
    href: (locale, report) => chartHref(locale, report.filters),
    poster: playPoster,
  });
}
