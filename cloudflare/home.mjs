import { getMatchday } from '../src/app/lib/queries/getMatchday.ts';
import { homeRevision } from '../src/app/lib/homeRevision.ts';

async function readJson(request, url, headers) {
  const res = await request(url, { headers, redirect: 'manual', signal: AbortSignal.timeout(3000) });
  if (res.status !== 200 || !res.headers.get('content-type')?.includes('application/json')) {
    throw new Error('Home revision unavailable');
  }
  return res.json();
}

async function latestInsight(settings, request) {
  const url = new URL('/rest/v1/ai_insights', settings.NEXT_PUBLIC_SUPABASE_URL);
  url.search = new URLSearchParams({
    select: 'headline,summary,bullets,sources,generated_at,expires_at',
    surface: 'eq.home', status: 'eq.success', order: 'generated_at.desc', limit: '1',
  });
  const rows = await readJson(request, url, { apikey: settings.NEXT_PUBLIC_SUPABASE_ANON_KEY });
  if (!Array.isArray(rows) || rows.length > 1) throw new Error('Invalid home insight response');
  return rows[0];
}

export const homeChecks = ['/revision/home-en', '/revision/home-localized'];

export async function currentHome(path, { manifest, settings, cache, cacheKey, ctx, request = fetch, now }) {
  const english = path === '/';
  const key = cacheKey(homeChecks[english ? 0 : 1]);
  const expected = manifest.homes[path];
  const hit = await cache.match(key);
  const until = Number(hit?.headers.get('x-yv-until'));
  if (until > now() && until <= now() + 300000) return await hit.text() === expected;
  const start = now();
  const [day, insight] = await Promise.all([
    getMatchday(route => readJson(request, 'https://site.api.espn.com/apis/site/v2/sports/soccer/all/' + route), now),
    english ? latestInsight(settings, request) : null,
  ]);
  const actual = await homeRevision(day, manifest.latest, insight);
  const kickoff = Date.parse(day.fixture?.kickoff);
  const deadlines = [start + 300000, kickoff - 4 * 3600000, kickoff, Date.parse(insight?.expires_at)];
  const expiry = Math.min(...deadlines.filter(time => time > start));
  if (expiry <= now()) return false;
  ctx.waitUntil(cache.put(key, new Response(actual, { headers: {
    'Cache-Control': 'public, max-age=300', 'X-YV-Until': String(expiry),
  } })).catch(() => console.warn('Home revision cache write failed')));
  return actual === expected;
}
