import { ImageResponse } from 'next/og';
import type { ReactElement } from 'react';
import { chartRequest, chartResponse, unavailable } from './chartCache';
import { previewFonts } from './previewFonts';
import { isSiteLanguage, type SiteLanguage } from './siteLanguages';

type StatChart<Row, Report extends object> = {
  maxLength: number;
  load: () => Promise<Row[] | null>;
  build: (rows: Row[], query: URLSearchParams) => Report;
  href: (locale: SiteLanguage, report: Report, square: boolean) => string;
  poster: (report: Report, locale: SiteLanguage, square: boolean) => ReactElement;
  available?: (report: Report) => boolean;
};

// These reports omit default filters. Reconstruct the expected URL from the
// resolved selection so unsupported filters never become independent cache keys.
export async function statChart<Row, Report extends object>(
  request: Request,
  chart: StatChart<Row, Report>,
) {
  const url = chartRequest(request);
  const locale = url?.searchParams.get('locale');
  if (!url || !isSiteLanguage(locale) || url.search.length > chart.maxLength) return unavailable(400);
  const params = url.searchParams;
  const square = params.get('format') === 'square';
  try {
    const [rows, fonts] = await Promise.all([chart.load(), previewFonts]);
    if (!rows?.length) return unavailable(503);
    const report = chart.build(rows, params);
    const href = chart.href(locale, report, square);
    const expected = new URL(href, url).searchParams;
    if (params.size !== expected.size || [...expected].some(([k, v]) => params.get(k) !== v)) return unavailable(400);
    if (chart.available && !chart.available(report)) return unavailable(404);
    return chartResponse(request, {
      href, report,
      render: () => new ImageResponse(chart.poster(report, locale, square), {
        width: 1200, height: square ? 1200 : 630, fonts,
      }).arrayBuffer(),
    });
  } catch {
    return unavailable(503);
  }
}
