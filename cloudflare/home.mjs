import { getMatchday } from '../src/app/lib/queries/getMatchday.ts';
import { homeRevision } from '../src/app/lib/homeRevision.ts';
import { readLineup, teams } from '../src/app/lib/matchday.ts';
import { fingerprint } from './page-revisions.mjs';

async function checked(request, url, headers) {
  const res = await request(url, { headers, redirect: 'manual', signal: AbortSignal.timeout(3000) });
  if (res.status !== 200 || !res.headers.get('content-type')?.includes('application/json')) {
    throw new Error('Home revision unavailable');
  }
  return res;
}

const espn = 'https://site.api.espn.com/apis/site/v2/sports/soccer/all/';

// ESPN regenerates the envelope clock even for unchanged fixtures. Match
// only its exact leading ASCII field; keep the original bytes for parsing.
function scheduleDigest(bytes) {
  const head = new TextDecoder('utf-8', { ignoreBOM: true }).decode(new Uint8Array(bytes, 0, Math.min(bytes.byteLength, 48)));
  const clock = /^\{"timestamp":"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ",/.exec(head);
  if (!clock) return fingerprint(bytes);
  return fingerprint(new Uint8Array(bytes, clock[0].length)).then(hash => 'schedule:' + hash);
}

// ESPN doesn't issue validators. Keep the public fixture and two digests, not
// entire schedules. If anything changes, reuse the exact bytes we just read.
export async function verifySchedule(snapshot, request = fetch, clock = Date.now) {
  const started = clock();
  const feeds = await Promise.all(Object.values(teams).map(async id => {
    const route = 'teams/' + id + '/schedule?fixture=true';
    const bytes = await (await checked(request, espn + route, { 'Accept-Encoding': 'identity' })).arrayBuffer();
    return { route, bytes, digest: await scheduleDigest(bytes) };
  }));
  const now = clock();
  if (snapshot && now >= snapshot.checked && now < Date.parse(snapshot.fixture.kickoff) &&
      feeds.every(({ route, digest }) => snapshot.digests[route] === digest)) {
    const { fixture } = snapshot;
    if (fixture.timed && now >= Date.parse(fixture.kickoff) - 4 * 3600000) {
      // Unchanged schedules still require a fresh roster within four hours.
      const event = await (await checked(request, espn + 'summary?event=' + fixture.id)).json();
      const selection = readLineup(event, fixture);
      return { day: { fixture, now, selection, partial: false }, snapshot };
    }
    return { day: { fixture, now, selection: 'unknown', partial: false }, snapshot };
  }
  const day = await getMatchday(async route => {
    const feed = feeds.find(f => f.route === route);
    if (feed) return JSON.parse(new TextDecoder().decode(feed.bytes));
    return (await checked(request, espn + route)).json();
  }, clock);
  return { day, snapshot: day.partial || !day.fixture ? null : {
    checked: started, fixture: day.fixture,
    digests: Object.fromEntries(feeds.map(({ route, digest }) => [route, digest])),
  } };
}

export async function latestInsight(settings, request = fetch) {
  const url = new URL('/rest/v1/ai_insights', settings.NEXT_PUBLIC_SUPABASE_URL);
  url.search = new URLSearchParams({
    select: 'headline,summary,bullets,sources,generated_at,expires_at',
    surface: 'eq.home', status: 'eq.success', order: 'generated_at.desc', limit: '1',
  });
  const rows = await (await checked(request, url, { apikey: settings.NEXT_PUBLIC_SUPABASE_ANON_KEY })).json();
  if (!Array.isArray(rows) || rows.length > 1) throw new Error('Invalid home insight response');
  return rows[0];
}

export const homeChecks = ['/revision/home-en', '/revision/home-localized'];

// The build has already done one full check. Share only its remaining
// five-minute lifetime, never a new window from deployment or first hit.
// Still verify the archive, availability and current English news separately.
function recentFixture(snapshot, now) {
  if (!snapshot || now < snapshot.checked) return null;
  const until = Math.min(snapshot.checked + 300000, Date.parse(snapshot.fixture.kickoff) - 4 * 3600000);
  if (!(now < until)) return null;
  return { day: { fixture: snapshot.fixture, selection: 'unknown', now, partial: false }, until };
}

export async function currentHome(path, { manifest, settings, cache, cacheKey, ctx, request = fetch, now, requireLiveSchedule, recordHome }, archive) {
  const english = path === '/';
  const key = cacheKey(homeChecks[english ? 0 : 1]);
  const expected = manifest.homes[path];
  const hit = await cache.match(key);
  const until = Number(hit?.headers.get('x-yv-until'));
  if (until > now() && until <= now() + 300000) {
    if (await hit.text() !== expected) return false;
    // A detached refresh has no archive timestamp. Use the shared archive
    // entry so a second isolate can reuse a foreground check without
    // rewriting the refresh or extending either freshness deadline.
    const background = hit.headers.get('x-yv-background') === '1';
    if (archive && !await archive(background ? undefined : { timestamp: hit.headers.get('x-yv-archive-checked') })) return false;
    recordHome?.(background ? 'background' : 'cache');
    return now() < until;
  }
  recordHome?.('live');
  const start = now();
  const proof = {};
  const [{ day, until: scheduleDeadline }, insight, matches] = await Promise.all([
    (requireLiveSchedule ? null : recentFixture(manifest.schedule, start)) ?? verifySchedule(manifest.schedule, request, now),
    english ? latestInsight(settings, request) : null,
    archive ? archive(proof) : true,
  ]);
  if (!matches) return false;
  const actual = await homeRevision(day, manifest.latest, insight);
  const kickoff = Date.parse(day.fixture?.kickoff);
  const deadlines = [start + 300000, scheduleDeadline, kickoff - 4 * 3600000, kickoff, Date.parse(insight?.expires_at)];
  const expiry = Math.min(...deadlines.filter(time => time > start));
  if (expiry <= now() || (archive && now() >= proof.verified + 300000)) return false;
  ctx.waitUntil(cache.put(key, new Response(actual, { headers: {
    'Cache-Control': 'public, max-age=300', 'X-YV-Until': String(expiry),
    ...(archive && { 'X-YV-Archive-Checked': String(proof.verified) }),
  } })).catch(() => console.warn('Home revision cache write failed')));
  return actual === expected;
}

// An authenticated staging timer verifies the fixture and insight only.
// The public request must independently check the archive. In particular
// never copy the previous archive timestamp into a refreshed proof.
export async function refreshHome({ manifest, settings, cache, cacheKey, request, now = Date.now }) {
  let pending;
  const matches = await currentHome('/', {
    manifest, settings, cacheKey, request, now, requireLiveSchedule: true,
    ctx: { waitUntil() {} },
    cache: {
      match: () => undefined,
      put(key, response) {
        response.headers.set('X-YV-Background', '1');
        pending = cache.put(key, response);
        return pending;
      },
    },
  });
  await pending;
  return matches;
}
