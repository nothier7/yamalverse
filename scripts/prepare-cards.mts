import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { createClient } from '@supabase/supabase-js';
import { ImageResponse } from 'next/og';
import { matchPoster } from '../src/app/cards/match/MatchPoster.tsx';
import { graphicData, crestData } from '../src/app/lib/crestData.ts';
import { matchCard } from '../src/app/lib/matchCard.ts';
import { withKeyPasses } from '../src/app/lib/keyPasses.ts';
import { FORMATS } from '../src/app/lib/matchCardFormat.ts';
import { previewVersion } from '../src/app/lib/matchPreview.ts';
import type { MatchDetail } from '../src/app/lib/queries/getMatchDetail.ts';
import { previewFonts } from '../src/app/lib/previewFonts.ts';
import { siteLanguages } from '../src/app/lib/siteLanguages.ts';
import { posterKey, publicGraphics } from './public-graphics.mjs';

// Generate only the default public social cards. Studio, user designs and
// corrections since the build still use the on-demand route.
async function prepare() {
  for (const file of ['.env.production.local', '.env.local', '.env.production', '.env']) {
    if (!existsSync(file)) continue;
    const env = parseEnv(await readFile(file, 'utf8'));
    for (const key of ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY']) {
      if (env[key]) process.env[key] ??= env[key];
    }
  }
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } });
  // One ordered public read for all language variants and both the cards
  // and the pages. This private build input is never a public asset.
  const { data, error, count } = await db.from('yamal_matches').select('*', { count: 'exact' })
    .order('id', { ascending: false }).returns<MatchDetail[]>();
  if (error || !data?.length || count !== data.length) throw new Error('Incomplete public match archive');
  const [logo, fonts] = await Promise.all([graphicData('/yamal-logo.png'), previewFonts]);
  if (!logo || !fonts) throw new Error('Missing match preview artwork');
  const manifest: Record<string, string> = {};
  const { width, height } = FORMATS.preview;
  const cache = await publicGraphics('matches');
  const artwork = posterKey('match-preview-v1', fonts);
  for (const raw of data) {
    const row = withKeyPasses(raw);
    if (!Number.isSafeInteger(row.id) || row.id <= 0) throw new Error('Invalid match ID');
    const version = previewVersion(row);
    const output = 'public/card-archive/' + row.id + '/' + version;
    await mkdir(output, { recursive: true });
    const [team, opponent] = await Promise.all([crestData(row.team), crestData(row.opponent)]);
    for (const locale of siteLanguages) {
      const file = '/' + locale + '-preview.png';
      const poster = matchPoster(matchCard(row, locale), 'preview', { logo, team, opponent });
      const png = await cache.png(version + file + ':' + artwork(poster), height, async () => {
        const image = new ImageResponse(poster, { width, height, fonts });
        return Buffer.from(await image.arrayBuffer());
      });
      await writeFile(output + file, png);
    }
    manifest[row.id] = version;
  }
  await writeFile('.next/cache/card-archive.json', JSON.stringify(manifest));
  await writeFile('.next/cache/match-details.json', JSON.stringify(data));
  if (process.env.VERCEL_ENV === 'production' && process.env.NEXT_PUBLIC_HOSTING_PLATFORM !== 'cloudflare') {
    const { prepareShotPosters } = await import('./prepare-shot-posters.mts');
    await prepareShotPosters(data, fonts);
  }
  await cache.finish();
}

if (process.env.VERCEL_ENV === 'production' || process.env.NEXT_PUBLIC_HOSTING_PLATFORM === 'cloudflare') {
  await prepare();
}
