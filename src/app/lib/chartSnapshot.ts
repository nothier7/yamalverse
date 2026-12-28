import 'server-only';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { unstable_cache } from 'next/cache';
import { readSnapshot } from './pitchStore';
import { cloudflarePitchSource, publishedPitch } from './publishedPitch';
import type { Season } from './topRight';

const live = unstable_cache(readSnapshot, ['top-right-v1'], { revalidate: 300, tags: ['top-right'] });

export async function cachedSnapshot(season: Season, liga: boolean) {
  if (process.env.NEXT_PUBLIC_HOSTING_PLATFORM !== 'cloudflare') return live(season, liga);

  const source = cloudflarePitchSource(process.env);
  // Production reaches Next for custom charts and unverified or changed
  // presets. Reusing the build asset here would undo the Worker's check.
  if (source === 'live') return publishedPitch(await readSnapshot(season, liga), season, liga);

  const file = 'pitch-' + season + '-' + (liga ? 'liga' : 'all') + '.json';
  if (source === 'build') {
    const path = join(/* turbopackIgnore: true */ process.cwd(), '.next/cache', file);
    return publishedPitch(JSON.parse(await readFile(path, 'utf8')), season, liga);
  }
  const { getCloudflareContext } = await import('@opennextjs/cloudflare');
  const assets = getCloudflareContext().env.ASSETS;
  const response = await assets?.fetch('https://assets.local/_yv-pages/' + file);
  if (!response?.ok) throw Error('Missing published comparison');
  return publishedPitch(await response.json(), season, liga);
}
