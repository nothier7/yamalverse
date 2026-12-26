import { revalidateTag } from 'next/cache';
import { refreshSeason } from '../../../lib/pitchRefresh';
import { syncPassing } from '../../../lib/syncPassing';

export const runtime = 'nodejs';
export const maxDuration = 120;

export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== 'Bearer ' + secret) {
    return new Response('Unauthorized',{status:401});
  }
  try {
    const key = (await request.text()).trim() || process.env.PITCHAPI_KEY;
    if (!key || !/^pk_live_[a-zA-Z0-9._-]{16,225}$/.test(key)) {
      return Response.json({ok:false,error:'Missing or invalid provider credentials'},{status:400});
    }
    const report = await refreshSeason(key);
    if (report.remaining) {
      return Response.json({ok:false,...report},{status:report.updated ? 202 : 503});
    }
    revalidateTag('top-right',{expire:0});
    // The archive may be imported after the provider refresh. Check for
    // unlinked appearances even when no league snapshot changed.
    try {
      const { missing, applied } = await syncPassing(key, { write: true, limit: 4, signal: AbortSignal.timeout(12000) });
      return Response.json({ok:true,...report, passing: { applied, remaining: missing - applied }});
    } catch (error) {
      console.error('Passing sync deferred', error instanceof Error ? error.message : 'unknown');
      return Response.json({ok:true,...report, passing: { deferred: true }});
    }
  } catch (error) {
    console.error('Top Right Lamine refresh failed', error instanceof Error ? error.message : 'unknown');
    return Response.json({ok:false, error:'Refresh incomplete; previous snapshot retained.'},{status:503});
  }
}
