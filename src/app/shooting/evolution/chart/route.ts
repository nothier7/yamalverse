import { evolutionImage, evolutionQuery, evolution } from '../../../lib/shotEvolution';
import { reportChart } from '../../../lib/reportChart';
import { poster } from '../Poster';

export async function GET(request: Request) {
  return reportChart(request, q => evolutionQuery(q) ? q : null, (games, filters, locale, square) => {
    const report = evolution(games, filters);
    if (!report?.from.covered || !report.to.covered ||
        report.from.key !== filters.get('from') || report.to.key !== filters.get('to')) return null;
    return { href: evolutionImage(locale, report, square), report, poster: () => poster(report, locale, square) };
  });
}
