import { buildHeadToHead } from '../../lib/headToHead';
import { opponentPreview, opponentTimeline, readOpponentPreview } from '../../lib/opponentTimeline';
import { reportChart } from '../../lib/reportChart';
import { poster } from './Poster';

export async function GET(request: Request) {
  return reportChart(request, readOpponentPreview, (games, { profile, locale }, _locale, square) => {
    const report = buildHeadToHead(profile, games);
    if (!report) return null;
    return {
      href: opponentPreview(profile.slug, locale, square), report: opponentTimeline(report.matches),
      poster: () => poster(profile, report, locale, square),
    };
  });
}
