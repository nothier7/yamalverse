import { revalidateTag } from 'next/cache';
import { authorizedRefresh, legacyRefreshEnabled } from '../../../lib/cronRefresh';

export const runtime = 'nodejs';
export const maxDuration = 120;

export async function POST(request: Request) {
  if (!authorizedRefresh(request)) {
    return new Response('Unauthorized',{status:401});
  }
  if (!legacyRefreshEnabled()) return new Response(null, { status: 410 });
  try {
    const key = (await request.text()).trim() || process.env.PITCHAPI_KEY;
    if (!key || !/^pk_live_[a-zA-Z0-9._-]{16,225}$/.test(key)) {
      return Response.json({ok:false,error:'Missing or invalid provider credentials'},{status:400});
    }
    const { refreshSeason } = await import('../../../lib/pitchRefresh');
    const report = await refreshSeason(key);
    if (report.remaining) {
      return Response.json({ok:false,...report},{status:report.updated ? 202 : 503});
    }
    revalidateTag('top-right',{expire:0});
    const { syncRecentPassing } = await import('../../../lib/syncPassing');
    return Response.json({ ok: true, ...report, passing: await syncRecentPassing(key) });
  } catch {
    console.error('Top Right Lamine refresh failed');
    return Response.json({ok:false, error:'Refresh incomplete; previous snapshot retained.'},{status:503});
  }
}
