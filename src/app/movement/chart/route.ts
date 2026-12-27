import { ImageResponse } from 'next/og';
import { chartRequest, chartResponse, unavailable } from '../../lib/chartCache';
import { cupGames, movementImage, readMovementChart } from '../../lib/movement';
import { previewFonts } from '../../lib/previewFonts';
import { movementPoster } from './Poster';

export async function GET(request: Request) {
  const url = chartRequest(request);
  if (!url) return unavailable(400);
  const selection = readMovementChart(url);
  if (selection.status !== 200) return unavailable(selection.status);
  const { report, locale, square } = selection;
  return chartResponse(request, {
    href: movementImage(locale, report.game?.id, square), report: cupGames,
    render: async () => new ImageResponse(movementPoster(report, locale, square), {
      width: 1200, height: square ? 1200 : 630, fonts: await previewFonts,
    }).arrayBuffer(),
  });
}
