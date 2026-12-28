import { ImageResponse } from 'next/og';
import { getMatchLog } from '../lib/queries/getMatchLog';
import { reportFonts } from '../lib/previewFonts';
import { SITE_ORIGIN } from '../lib/siteOrigin';
import { readTeammatePreview } from '../lib/teammatePreview';
import { teammateSelection } from '../lib/teammateSelection';
import { teammatesArchive } from '../lib/teammatesArchive';
import { teammatePoster } from '../teammates/Preview';

function fallback() {
  return new Response(null, {
    status: 307, headers: { Location: SITE_ORIGIN + '/og-image.jpeg', 'Cache-Control': 'no-store' },
  });
}

function invalid() {
  return new Response(null, { status: 400, headers: { 'Cache-Control': 'no-store' } });
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const preview = url.search.length <= 256 && readTeammatePreview(url.searchParams);
  if (!preview) return invalid();
  try {
    const [matches, fonts] = await Promise.all([getMatchLog(), reportFonts]);
    if (!matches?.length || !fonts) return fallback();
    const archive = teammatesArchive(matches);
    if (!archive.verified) return fallback();
    const selection = teammateSelection(archive, preview.filters);
    if (!selection) return invalid();
    const image = new ImageResponse(teammatePoster(preview.locale, selection), { width: 1200, height: 630, fonts });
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
