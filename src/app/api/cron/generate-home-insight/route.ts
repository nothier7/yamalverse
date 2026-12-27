import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { authorizedRefresh, legacyRefreshEnabled } from '../../../lib/cronRefresh';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

export async function GET(request: Request) {
  if (!authorizedRefresh(request)) {
    return new Response('Unauthorized', { status: 401 });
  }
  if (!legacyRefreshEnabled()) return new Response(null, { status: 410 });

  try {
    const { generateScheduledInsight } = await import('../../../lib/ai-insights/generateHomeInsight');
    const generation = await generateScheduledInsight();
    let revalidationError: string | null = null;

    try {
      revalidatePath('/');
    } catch {
      revalidationError = 'Homepage revalidation failed.';
      console.error('Failed to revalidate homepage after insight generation');
    }

    return NextResponse.json({
      ok: true,
      insightId: generation.insight.id,
      generatedAt: generation.insight.generated_at,
      angleType: generation.angleType,
      sourceCount: generation.sourceCount,
      attemptCount: generation.attemptCount,
      revalidated: revalidationError === null,
      revalidationError,
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Insight generation failed.' }, { status: 500 });
  }
}
