import { ImageResponse } from 'next/og';
import { getStory } from '../../../comparison/storyData';
import { storyPoster } from '../../../comparison/StoryPoster';
import { storySlug } from '../../../lib/comparisonStorySlugs';
import { previewFonts } from '../../../lib/previewFonts';
import { isSiteLanguage } from '../../../lib/siteLanguages';

function unavailable(status: number) {
  return new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function GET(request: Request, { params }: { params: Promise<{ milestone: string }> }) {
  const slug = storySlug((await params).milestone);
  if (!slug) return unavailable(404);
  const { search, searchParams } = new URL(request.url);
  const locale = searchParams.get('locale');
  const square = searchParams.get('format') === 'square';
  if (search.length > 64 || !isSiteLanguage(locale) || searchParams.size !== (square ? 2 : 1)) {
    return unavailable(400);
  }
  try {
    const [story, fonts] = await Promise.all([getStory(slug), previewFonts]);
    if (!story) return unavailable(503);
    const image = new ImageResponse(storyPoster(story, locale, square), { width: 1200, height: square ? 1200 : 630, fonts });
    return new Response(await image.arrayBuffer(), {
      headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=60' },
    });
  } catch {
    return unavailable(503);
  }
}
