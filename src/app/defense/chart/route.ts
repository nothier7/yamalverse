import { statChart } from '../../lib/statChart';
import { getDefenseLog } from '../../lib/queries/getMatchLog';
import { defenseImage, defenseReport } from '../../lib/defense';
import { defensePoster } from '../Poster';

export async function GET(request: Request) {
  return statChart(request, {
    maxLength: 160,
    load: getDefenseLog,
    build: defenseReport,
    href: (locale, report) => defenseImage(locale, report.filters),
    poster: defensePoster,
  });
}
