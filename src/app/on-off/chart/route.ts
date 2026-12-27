import { onOffImage, onOffQuery, onOffReport, onOffParams } from '../../lib/onOff';
import { reportChart } from '../../lib/reportChart';
import { poster } from './Poster';

export async function GET(request: Request) {
  return reportChart(request, onOffQuery, (games, filters, locale, square) => {
    const report = onOffReport(games, filters);
    const canonical = onOffParams(report.filters);
    if (!report.visible.length || [...filters].some(([key, value]) => canonical.get(key) !== value)) return null;
    return { href: onOffImage(locale, report.filters, square), report, poster: () => poster(report, locale, square) };
  });
}
