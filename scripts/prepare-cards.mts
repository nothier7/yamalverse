import { copyFile, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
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
  let rendered = 0;
  for (const raw of data) {
    const row = withKeyPasses(raw);
    if (!Number.isSafeInteger(row.id) || row.id <= 0) throw new Error('Invalid match ID');
    const version = previewVersion(row);
    const output = 'public/card-archive/' + row.id + '/' + version;
    const cache = '.next/cache/match-cards/' + version;
    await Promise.all([mkdir(output, { recursive: true }), mkdir(cache, { recursive: true })]);
    const [team, opponent] = await Promise.all([crestData(row.team), crestData(row.opponent)]);
    for (const locale of siteLanguages) {
      const file = '/' + locale + '-preview.png';
      if (!existsSync(cache + file)) {
        const poster = matchPoster(matchCard(row, locale), 'preview', { logo, team, opponent });
        const image = new ImageResponse(poster, { width, height, fonts });
        const png = Buffer.from(await image.arrayBuffer());
        if (png.readUInt32BE(0) !== 0x89504e47 ||
            png.readUInt32BE(16) !== width || png.readUInt32BE(20) !== height) {
          throw new Error('Invalid social card for ' + row.id);
        }
        await writeFile(cache + file + '.tmp', png);
        await rename(cache + file + '.tmp', cache + file);
        rendered++;
      }
      await copyFile(cache + file, output + file);
    }
    manifest[row.id] = version;
  }
  await writeFile('.next/cache/card-archive.json', JSON.stringify(manifest));
  await writeFile('.next/cache/match-details.json', JSON.stringify(data));
  if (process.env.VERCEL_ENV === 'production' && process.env.NEXT_PUBLIC_HOSTING_PLATFORM !== 'cloudflare') {
    const { prepareShotPosters } = await import('./prepare-shot-posters.mts');
    await prepareShotPosters(data, fonts);
  }
  console.log('Match previews: %d matches, %d rendered, %d reused', data.length, rendered,
    data.length * siteLanguages.length - rendered);
}

if (process.env.VERCEL_ENV === 'production' || process.env.NEXT_PUBLIC_HOSTING_PLATFORM === 'cloudflare') {
  await prepare();
}
