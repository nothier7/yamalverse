import { archiveMarker } from './page-revisions.mjs';
import { latestInsight, verifySchedule } from './home.mjs';

// Only the private rehearsal entry point imports this. Exercise real
// dependencies behind the staging gate, without returning any source data.
export async function homeProfile(path, { settings, manifest, request = fetch, asset }) {
  try {
    switch (path) {
      case 'gate': break;
      case 'marker':
        if (!manifest.archiveMarker || await archiveMarker(settings, request) !== manifest.archiveMarker) {
          return new Response(null, { status: 409 });
        }
        break;
      case 'insight':
        await latestInsight(settings, request);
        break;
      case 'schedule': {
        const headers = new Headers();
        const { day } = await verifySchedule(manifest.schedule, request, Date.now,
          mode => headers.set('x-yv-schedule-check', mode));
        if (day.partial) return new Response(null, { status: 503 });
        return new Response(null, { status: 204, headers });
      }
      case 'asset': {
        const response = await asset();
        const ok = response.status === 200 && /^application\/(?:x-)?gzip\b/.test(response.headers.get('content-type'));
        if (!ok || !(await response.arrayBuffer()).byteLength) return new Response(null, { status: 502 });
        break;
      }
      default: return new Response(null, { status: 404 });
    }
    return new Response(null, { status: 204 });
  } catch {
    return new Response(null, { status: 502 });
  }
}
