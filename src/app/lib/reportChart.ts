import { ImageResponse } from 'next/og';
import { chartRequest, chartResponse, unavailable } from './chartCache';
import type { ReactElement } from 'react';
import { getMatchLog, type MatchLogRow } from './queries/getMatchLog';
import { isSiteLanguage, type SiteLanguage } from './siteLanguages';
import { reportFonts as fonts } from './previewFonts';

type Chart = { href: string; report: object; poster: () => ReactElement };

export async function reportChart<T>(
  request: Request,
  parse: (params: URLSearchParams) => T | null,
  select: (games: MatchLogRow[], filters: T, locale: SiteLanguage, square: boolean) => Chart | null,
  readLog: typeof getMatchLog = getMatchLog,
) {
  const q = chartRequest(request)?.searchParams;
  if (!q) return unavailable(400);
  const locale = q.get('locale');
  const square = q.has('format');
  const filters = parse(q);
  if (!isSiteLanguage(locale) || filters === null) return unavailable(400);
  try {
    const [games, typefaces] = await Promise.all([readLog(), fonts]);
    if (!games?.length) return unavailable(503);
    const chart = select(games, filters, locale, square);
    if (!chart) return unavailable(404);
    return chartResponse(request, {
      href: chart.href, report: chart.report,
      render: () => new ImageResponse(chart.poster(), {
        width: 1200, height: square ? 1200 : 630, fonts: typefaces,
      }).arrayBuffer(),
    });
  } catch {
    return unavailable(503);
  }
}
