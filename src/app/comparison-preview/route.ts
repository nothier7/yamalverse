import { ImageResponse } from 'next/og';
import { comparisonPoster } from '../comparison/Preview';
import { getRaceSnapshot } from '../comparison/raceData';
import { parsePreviewParams } from '../lib/comparisonPreview';
import { previewFonts } from '../lib/previewFonts';
import { SITE_ORIGIN } from '../lib/siteOrigin';

function fallback() {
  return new Response(null, {
    status: 307, headers: { Location: SITE_ORIGIN + '/og-image.jpeg', 'Cache-Control': 'no-store' },
  });
}

export async function GET(request: Request) {
  const { search, searchParams } = new URL(request.url);
  const params = search.length <= 128 && parsePreviewParams(searchParams);
  if (!params) return new Response(null, { status: 400, headers: { 'Cache-Control': 'no-store' } });
  const { locale, rival, selection } = params;
  try {
    const [snapshot, typefaces] = await Promise.all([getRaceSnapshot(rival, selection), previewFonts]);
    if (!snapshot) return fallback();
    const image = new ImageResponse(comparisonPoster({ ...snapshot, stat: selection.stat, locale }), {
      width: 1200, height: 630, fonts: typefaces,
    });
    // ImageResponse renders on stream consumption. Catch failures before sending a partial PNG.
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
