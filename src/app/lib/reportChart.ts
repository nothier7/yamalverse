import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import type { ReactElement } from 'react';
import { getMatchLog, type MatchLogRow } from './queries/getMatchLog';
import { isSiteLanguage, type SiteLanguage } from './siteLanguages';
import { previewFonts } from './previewFonts';

const fonts = Promise.all([previewFonts, readFile(join(process.cwd(),
  'node_modules/@fontsource/geist/files/geist-latin-ext-800-normal.woff'))])
  .then(([base, data]) => [...(base ?? []), { name: 'GeistExt', weight: 800 as const, data }]);

function unavailable(status: number) {
  return new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
}

type Render = (games: MatchLogRow[], filters: URLSearchParams, locale: SiteLanguage, square: boolean) => ReactElement | null;

export async function reportChart(q: URLSearchParams, filters: URLSearchParams | null, render: Render) {
  const locale = q.get('locale');
  const square = q.has('format');
  if (!isSiteLanguage(locale) || !filters) return unavailable(400);
  try {
    const [games, typefaces] = await Promise.all([getMatchLog(), fonts]);
    if (!games?.length) return unavailable(503);
    const element = render(games, filters, locale, square);
    if (!element) return unavailable(404);
    const image = new ImageResponse(element, { width: 1200, height: square ? 1200 : 630, fonts: typefaces });
    return new Response(await image.arrayBuffer(), { headers: {
      'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=60',
    } });
  } catch {
    return unavailable(503);
  }
}
