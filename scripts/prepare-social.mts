import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import { ImageResponse } from 'next/og';
import { bigGamePoster } from '../src/app/big-games/Preview.tsx';
import { rankingSnapshots } from '../src/app/big-games/rankingSnapshots.ts';
import { classifyBigGames, ROUND_FILTERS } from '../src/app/lib/bigGames.ts';
import { bigGameReport } from '../src/app/lib/bigGameReport.ts';
import { bigGameSocial } from '../src/app/lib/bigGameSocial.ts';
import { competitionKey } from '../src/app/lib/competitionKey.ts';
import { previewFonts } from '../src/app/lib/previewFonts.ts';
import { siteLanguages } from '../src/app/lib/siteLanguages.ts';
import type { MatchDetail } from '../src/app/lib/queries/getMatchDetail.ts';

// Use the same React poster, filters, fonts and public archive as the live
// route. Cache by rendered element tree, not by URL: corrections change it.
const rows: MatchDetail[] = JSON.parse(await readFile('.next/cache/match-details.json', 'utf8'));
const entries = classifyBigGames(rows.map(row => ({ ...row,
  competition: row.competition && competitionKey(row.competition) })), rankingSnapshots);
const fonts = await previewFonts;
if (!fonts || !entries.length) throw Error('Missing social poster inputs');
const cache = '.next/cache/ranking-cards';
const output = '.open-next/assets/_yv-pages/posters';
await Promise.all([cache, output].map(dir => mkdir(dir, { recursive: true })));
const index: Record<string, string> = {};
let rendered = 0;
const seed = createHash('sha256').update('big-games-png-v1');
for (const font of fonts) seed.update(font.data);
const views = ['', 'view=ranked', 'view=ranked&top=15', 'view=ranked&top=20', 'view=knockout'];
for (const view of views) {
  const params = new URLSearchParams(view);
  const matches = bigGameReport(entries, params, 'en').qualifying;
  const searches = new Set(['', ...matches.map(({ match }) => match.opponent)]);
  const selections = [...searches].map(q => {
    const selection = new URLSearchParams(params);
    if (q) selection.set('q', q);
    return selection;
  });
  if (view === 'view=knockout') {
    for (const round of ROUND_FILTERS) selections.push(new URLSearchParams({ view: 'knockout', round: round.value }));
  }
  for (const filters of selections) for (const locale of siteLanguages) {
    const report = bigGameReport(entries, filters, locale);
    const social = bigGameSocial(report, locale);
    if (!social) continue;
    const poster = bigGamePoster(report, social.context, locale);
    const name = seed.copy().update(JSON.stringify(poster, (key, value) => key === '_owner' ? undefined : value))
      .digest('hex') + '.png';
    const target = cache + '/' + name;
    let png = await readFile(target).catch(() => null);
    if (!png) {
      png = Buffer.from(await new ImageResponse(poster, { width: 1200, height: 630, fonts }).arrayBuffer());
      await writeFile(target + '.tmp', png);
      await rename(target + '.tmp', target);
      rendered++;
    }
    if (png.readUInt32BE(0) !== 0x89504e47 || png.readUInt32BE(16) !== 1200 || png.readUInt32BE(20) !== 630) {
      throw Error('Invalid Big Games poster');
    }
    await writeFile(output + '/' + name, png);
    index[social.image.url] = name;
  }
}
await writeFile('.open-next/posters.json', JSON.stringify(index));
console.log('Big Games posters: %d paths, %d rendered', Object.keys(index).length, rendered);
