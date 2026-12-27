import { comboImage, comboQuery, comboReport, comboParams } from '../../../lib/goalCombinations';
import { reportChart } from '../../../lib/reportChart';
import { poster } from './Poster';

export async function GET(request: Request) {
  return reportChart(request, comboQuery, (games, filters, locale, square) => {
    const report = comboReport(games, filters);
    const canonical = comboParams(report.filters);
    if (!report.covered || [...filters].some(([key, value]) => canonical.get(key) !== value)) return null;
    return { href: comboImage(locale, report.filters, square), report, poster: () => poster(report, locale, square) };
  });
}
