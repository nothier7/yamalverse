import { buildHeadToHead } from '../../lib/headToHead';
import { readOpponentPreview } from '../../lib/opponentTimeline';
import { reportChart } from '../../lib/reportChart';
import { poster } from './Poster';

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const options = readOpponentPreview(q);
  return reportChart(q, options ? q : null, (games, _filters, locale, square) => {
    if (!options || (locale !== 'en' && locale !== 'es')) return null;
    const report = buildHeadToHead(options.profile, games);
    return report ? poster(options.profile, report, locale, square) : null;
  });
}
