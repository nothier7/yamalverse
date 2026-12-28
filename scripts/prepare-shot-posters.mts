import { copyFile, mkdir, readFile, readdir, rename, unlink, writeFile } from 'node:fs/promises';
import { ImageResponse } from 'next/og';
import { competitionKey } from '../src/app/lib/competitionKey.ts';
import type { previewFonts } from '../src/app/lib/previewFonts.ts';
import type { MatchLogRow } from '../src/app/lib/queries/getMatchLog.ts';
import { shotReport } from '../src/app/lib/shotMap.ts';
import { posterDirectory, posterPresets, shotPosterFile, validPoster } from '../src/app/lib/shotPosterArchive.ts';
import { siteLanguages } from '../src/app/lib/siteLanguages.ts';
import { poster } from '../src/app/shot-map/Poster.tsx';

// Reuse the public card build input. Only the PNGs enter the route trace.
export async function prepareShotPosters(rows: MatchLogRow[], fonts: NonNullable<Awaited<typeof previewFonts>>) {
  const games = rows.map(row => ({ ...row, competition: row.competition && competitionKey(row.competition) }));
  // Turbopack excludes .next from file tracing, so copy this release's
  // artwork into a private build directory, never into public/.
  const cache = '.next/cache/shot-posters';
  const directories = [cache, posterDirectory];
  await Promise.all(directories.map(dir => mkdir(dir, { recursive: true })));
  const current = new Set<string>();
  let rendered = 0;
  let reused = 0;
  for (const query of posterPresets) {
    const report = shotReport(games, new URLSearchParams(query));
    for (const locale of siteLanguages) for (const square of [false, true]) {
      const file = shotPosterFile(report, locale, square);
      if (!file) continue;
      const path = cache + '/' + file;
      const cached = await readFile(path).catch(() => null);
      if (cached && validPoster(cached, square)) {
        reused++;
      } else {
        const image = new ImageResponse(poster(report, locale, square), { width: 1200, height: square ? 1200 : 630, fonts });
        const png = Buffer.from(await image.arrayBuffer());
        if (!validPoster(png, square)) throw new Error('Invalid shot poster: ' + file);
        await writeFile(path + '.tmp', png);
        await rename(path + '.tmp', path);
        rendered++;
      }
      await copyFile(path, posterDirectory + '/' + file);
      current.add(file);
    }
  }
  // Keep the Function trace bounded across restored Vercel build caches.
  for (const dir of directories) for (const file of await readdir(dir)) {
    if (/^[a-f0-9]{16}\.png$/.test(file) && !current.has(file)) await unlink(dir + '/' + file);
  }
  console.log('Shot posters: %d rendered, %d reused', rendered, reused);
}
