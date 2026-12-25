import { ImageResponse } from 'next/og';
import { bigGamePoster } from '../big-games/Preview';
import { getBigGameReport } from '../big-games/report';
import { bigGameSocial, readBigGamePreview } from '../lib/bigGameSocial';
import { bigGameParams } from '../lib/bigGames';
import { previewFonts } from '../lib/previewFonts';
import { SITE_ORIGIN } from '../lib/siteOrigin';

function fallback() {
  return new Response(null, {
    status: 307, headers: { Location: SITE_ORIGIN + '/og-image.jpeg', 'Cache-Control': 'no-store' },
  });
}

function invalid() {
  return new Response(null, { status: 400, headers: { 'Cache-Control': 'no-store' } });
}

export async function GET(request: Request) {
  const { search, searchParams } = new URL(request.url);
  const params = search.length <= 1024 && readBigGamePreview(searchParams);
  if (!params) return invalid();
  const { locale, filters } = params;
  try {
    const [report, fonts] = await Promise.all([getBigGameReport(filters.toString(), locale), previewFonts]);
    if (!report) return fallback();
    const normalized = bigGameParams(report.filters);
    if (normalized.size !== filters.size || [...filters].some(([key, value]) => normalized.get(key) !== value)) return invalid();
    const social = bigGameSocial(report, locale);
    if (!social) return fallback();
    const image = new ImageResponse(bigGamePoster(report, social.context, locale), { width: 1200, height: 630, fonts });
    return new Response(await image.arrayBuffer(), {
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=60',
      },
    });
  } catch {
    return fallback();
  }
}
