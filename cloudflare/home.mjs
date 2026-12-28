import { getMatchday } from '../src/app/lib/queries/getMatchday.ts';
import { homeRevision } from '../src/app/lib/homeRevision.ts';
import { insightMarkup } from '../src/app/lib/ai-insights/insightMarkup.ts';
import { readLineup, teams } from '../src/app/lib/matchday.ts';
import { createHash } from 'node:crypto';

async function checked(request, url, headers) {
  const res = await request(url, { headers, redirect: 'manual', signal: AbortSignal.timeout(3000) });
  if (res.status !== 200 || !res.headers.get('content-type')?.includes('application/json')) {
    throw new Error('Home revision unavailable');
  }
  return res;
}

const espn = 'https://site.api.espn.com/apis/site/v2/sports/soccer/all/';
const schedules = Object.values(teams).map(id => 'teams/' + id + '/schedule?fixture=true');
const insightPath = '/rest/v1/ai_insights?' + new URLSearchParams({
  select: 'headline,summary,bullets,sources,generated_at,expires_at',
  surface: 'eq.home', status: 'eq.success', order: 'generated_at.desc', limit: '1',
});
const envelope = new TextDecoder('utf-8', { ignoreBOM: true });

// ESPN regenerates the envelope clock even for unchanged fixtures. Match
// only its exact leading ASCII field; keep the original bytes for parsing.
function scheduleDigest(bytes) {
  const head = envelope.decode(new Uint8Array(bytes, 0, Math.min(bytes.byteLength, 48)));
  const clock = /^\{"timestamp":"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ",/.exec(head);
  // Feed a view directly to the native hash, avoiding an async digest's
  // input copy of both schedules. Keep the original manifest format.
  const body = new Uint8Array(bytes, clock ? clock[0].length : 0);
  const digest = createHash('sha256').update(body).digest('hex');
  return clock ? 'schedule:' + digest : digest;
}

// A provider edit can invalidate the build digests for the rest of a release.
// Keep one alternate parse per build, never response bytes, a lineup or a
// freshness verdict. Both feeds must still be fetched and hashed each time.
const parsedSchedules = new WeakMap();

export async function verifySchedule(snapshot, request = fetch, clock = Date.now, recordSchedule) {
  const started = clock();
  const feeds = await Promise.all(schedules.map(async route => {
    const bytes = await (await checked(request, espn + route, { 'Accept-Encoding': 'identity' })).arrayBuffer();
    return { route, bytes, digest: scheduleDigest(bytes) };
  }));
  const now = clock();
  const matched = [snapshot, parsedSchedules.get(snapshot)].find(candidate =>
    candidate && now >= candidate.checked && now < Date.parse(candidate.fixture.kickoff) &&
    feeds.every(({ route, digest }) => candidate.digests[route] === digest));
  if (matched) {
    recordSchedule?.(matched === snapshot ? 'build-digest' : 'isolate-digest');
    const { fixture } = matched;
    if (fixture.timed && now >= Date.parse(fixture.kickoff) - 4 * 3600000) {
      // Unchanged schedules still require a fresh roster within four hours.
      const event = await (await checked(request, espn + 'summary?event=' + fixture.id)).json();
      const selection = readLineup(event, fixture);
      return { day: { fixture, now, selection, partial: false }, snapshot: matched };
    }
    return { day: { fixture, now, selection: 'unknown', partial: false }, snapshot: matched };
  }
  recordSchedule?.('parse');
  const day = await getMatchday(async route => {
    const feed = feeds.find(f => f.route === route);
    if (feed) return JSON.parse(new TextDecoder().decode(feed.bytes));
    return (await checked(request, espn + route)).json();
  }, clock);
  const parsed = day.partial || !day.fixture ? null : {
    checked: started, fixture: day.fixture,
    digests: Object.fromEntries(feeds.map(({ route, digest }) => [route, digest])),
  };
  if (snapshot && parsed) parsedSchedules.set(snapshot, parsed);
  return { day, snapshot: parsed };
}

export async function latestInsight(settings, request = fetch) {
  const url = new URL(insightPath, settings.NEXT_PUBLIC_SUPABASE_URL);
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

export async function currentHome(path, options, archive) {
  const { manifest, cache, cacheKey, now, recordHome } = options;
  const english = path === '/';
  const key = cacheKey(homeChecks[english ? 0 : 1]);
  const expected = manifest.homes[path];
  const hit = await cache.match(key);
  const until = Number(hit?.headers.get('x-yv-until'));
  if (until > now() && until <= now() + 300000) {
    const value = await hit.text();
    if (value !== expected) {
      if (!english || !manifest.homeCard || !value.startsWith(expected + '\n')) return false;
      options.homeCard = insightMarkup(JSON.parse(value.slice(expected.length + 1)));
    }
    // A detached refresh has no archive timestamp. Use the shared archive
    // entry so a second isolate can reuse a foreground check without
    // rewriting the refresh or extending either freshness deadline.
    const background = hit.headers.get('x-yv-background') === '1';
    if (archive && !await archive(background ? undefined : { timestamp: hit.headers.get('x-yv-archive-checked') })) return false;
    recordHome?.(background ? 'background' : 'cache');
    options.homeUntil = until;
    return now() < until;
  }
  recordHome?.('live');
  return verifyHome(path, key, options, archive);
}

async function verifyHome(path, key, options, archive) {
  const { manifest, settings, cache, ctx, request = fetch, now, requireLiveSchedule } = options;
  const start = now();
  const proof = archive ? {} : undefined;
  const [{ day, until: scheduleDeadline }, insight, matches] = await Promise.all([
    (requireLiveSchedule ? null : recentFixture(manifest.schedule, start)) ??
      verifySchedule(manifest.schedule, request, now, options.recordSchedule),
    path === '/' ? latestInsight(settings, request) : null,
    archive ? archive(proof) : true,
  ]);
  if (!matches) return false;
  // Only the English archive template can vary independently of the
  // verified shell. Older deployments keep their original digest contract.
  const slot = path === '/' && manifest.homeCard;
  const actual = homeRevision(day, manifest.latest, slot ? null : insight);
  let value = actual;
  if (slot && actual === manifest.homes[path] && insight && Date.parse(insight.expires_at) > start &&
      Date.parse(insight.generated_at) >= Date.parse(manifest.latest)) {
    options.homeCard = insightMarkup(insight);
    value += '\n' + JSON.stringify(insight);
  }
  const kickoff = Date.parse(day.fixture?.kickoff);
  const deadlines = [start + 300000, scheduleDeadline, kickoff - 4 * 3600000, kickoff, Date.parse(insight?.expires_at)];
  const expiry = Math.min(...deadlines.filter(time => time > start));
  if (expiry <= now() || (archive && now() >= proof.verified + 300000)) return false;
  options.homeUntil = expiry;
  const write = cache.put(key, new Response(value, { headers: {
    'Cache-Control': 'public, max-age=300', 'X-YV-Until': String(expiry),
    ...(!ctx && { 'X-YV-Background': '1' }),
    ...(archive && { 'X-YV-Archive-Checked': String(proof.verified) }),
  } }));
  if (ctx) ctx.waitUntil(write.catch(() => console.warn('Home revision cache write failed')));
  else await write;
  return actual === manifest.homes[path];
}

// An authenticated staging timer verifies the fixture and insight only.
// The public request must independently check the archive. In particular
// never copy the previous archive timestamp into a refreshed proof.
export function refreshHome({ manifest, settings, cache, cacheKey, request, now = Date.now, recordSchedule }) {
  return verifyHome('/', cacheKey(homeChecks[0]), {
    manifest, settings, cache, request, now, recordSchedule, requireLiveSchedule: true,
  });
}
