import { pathToFileURL } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';

const site = 'https://www.yamalverse.com';
const reports = ['/', '/big-games', '/studio'];
const paths = [...reports, '/robots.txt', '/sitemap.xml'];

export async function checkSite({ request = fetch, build, checkVisitors = Boolean(build) } = {}) {
  const read = async (path, visitor = false) => {
    const headers = path === '/' ? { 'x-yv-check': 'release' } : {};
    if (visitor) headers.cookie = 'yv_health=1';
    const res = await request(site + path, {
      redirect: 'manual', signal: AbortSignal.timeout(10000), headers,
    });
    if (res.status !== 200 || !res.headers.has('cf-ray') || res.headers.has('x-vercel-id')) {
      await res.body?.cancel();
      throw Error('Unexpected response: ' + path + ' (' + res.status + ')' + (visitor ? ' with cookie' : ''));
    }
    if (path === '/' && build && res.headers.get('x-yv-build') !== build) {
      await res.body?.cancel();
      throw Error('Build not visible yet');
    }
    if (!visitor && !reports.includes(path)) return res.text();
    if (/\bnoindex\b/i.test(res.headers.get('x-robots-tag') ?? '')) {
      throw Error('Indexing disabled: ' + path);
    }
    const page = await res.text();
    const canonical = page.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    if ((canonical !== site + path && !(path === '/' && canonical === site)) ||
        !/<main\b/.test(page) || /<meta name="robots" content="[^"]*noindex/i.test(page)) {
      throw Error('Invalid document: ' + path);
    }
    return page;
  };
  const [home, , studio, robots, xml] = await Promise.all(paths.map(path => read(path)));
  if (!/<meta name="google-site-verification" content="[^"]+"/.test(home) ||
      !home.includes('home-insight-title') || !studio.includes('race-preview')) {
    throw Error('Missing homepage verification, insight or Studio preview');
  }
  if (!robots.split(/\r?\n/).includes('Sitemap: ' + site + '/sitemap.xml') ||
      !/User-Agent:\s*\*\s+Allow:\s*\/\s/i.test(robots)) throw Error('Unexpected crawler rules');
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  const unique = new Set(urls);
  if (unique.size !== urls.length || urls.length < 1000 || !unique.has(site + '/big-games') ||
      urls.some(link => !link.startsWith(site + '/') && link !== site)) {
    throw Error('Incomplete or inconsistent sitemap');
  }
  // Cookies bypass prebuilt HTML. Check Next on the candidate and scheduled
  // monitor, but don't let an old broken fallback block its replacement.
  if (checkVisitors) await Promise.all([read('/', true), read('/es', true)]);
  return urls.length;
}

// The first edge may still serve the old build. Bound retries and avoid
// relying on third-party services for a decision to restore production.
export async function checkWithRetry(options, wait = sleep) {
  for (const pause of [0, 5000, 10000, 15000, 20000]) {
    if (pause) await wait(pause);
    try {
      return await checkSite(options);
    } catch (error) {
      if (pause === 20000) throw error;
    }
  }
}

// The apex is a zone rule, not part of the www Worker. Alert on a broken
// redirect in the scheduled monitor without rolling back a healthy release.
export async function checkApex(request = fetch) {
  const sample = '/chance-creation?view=zones';
  await Promise.all(['http', 'https'].map(async protocol => {
    const response = await request(protocol + '://yamalverse.com' + sample, {
      redirect: 'manual', signal: AbortSignal.timeout(10000),
    });
    await response.body?.cancel();
    if (response.status !== 308 || response.headers.get('location') !== site + sample ||
        !response.headers.has('cf-ray') || response.headers.has('x-vercel-id')) {
      throw Error('Broken ' + protocol + ' apex redirect (' + response.status + ')');
    }
  }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [urls] = await Promise.all([checkWithRetry({ checkVisitors: true }), checkApex()]);
  console.log('Live Cloudflare reports, verification, redirects and robots passed. Sitemap URLs:', urls);
}
