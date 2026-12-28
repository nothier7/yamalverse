import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import { ImageResponse } from 'next/og';
import type { ReactElement } from 'react';
import { bigGamePoster } from '../src/app/big-games/Preview.tsx';
import { rankingSnapshots } from '../src/app/big-games/rankingSnapshots.ts';
import { classifyBigGames, ROUND_FILTERS } from '../src/app/lib/bigGames.ts';
import { bigGameReport } from '../src/app/lib/bigGameReport.ts';
import { withKeyPasses } from '../src/app/lib/keyPasses.ts';
import { bigGameSocial } from '../src/app/lib/bigGameSocial.ts';
import { competitionKey } from '../src/app/lib/competitionKey.ts';
import { previewFonts, reportFonts } from '../src/app/lib/previewFonts.ts';
import { siteLanguages } from '../src/app/lib/siteLanguages.ts';
import { teammatePoster } from '../src/app/teammates/Preview.tsx';
import { teammatePreviewUrl } from '../src/app/lib/teammatePreview.ts';
import { teammateSelection } from '../src/app/lib/teammateSelection.ts';
import { teammateSnapshots } from '../src/app/lib/teammateSnapshots.ts';
import { teammatesArchive } from '../src/app/lib/teammatesArchive.ts';
import type { MatchDetail } from '../src/app/lib/queries/getMatchDetail.ts';

// Use the same React poster, filters, fonts and public archive as the live
// route. Cache by rendered element tree, not by URL: corrections change it.
const rows: MatchDetail[] = JSON.parse(await readFile('.next/cache/match-details.json', 'utf8'));
const entries = classifyBigGames(rows.map(row => ({ ...withKeyPasses(row),
  competition: row.competition && competitionKey(row.competition) })), rankingSnapshots);
const [fonts, extended] = await Promise.all([previewFonts, reportFonts]);
const partners = teammatesArchive(rows);
if (!fonts || !extended?.some(font => font.name === 'GeistExt') || !entries.length ||
    !partners.starts.length || !partners.pitch.length) throw Error('Missing social poster inputs');
const cache = '.next/cache/ranking-cards';
const output = '.open-next/assets/_yv-pages/posters';
await Promise.all([cache, output].map(dir => mkdir(dir, { recursive: true })));
const index: Record<string, string> = {};
let rendered = 0;
function renderer(version: string, faces: NonNullable<Awaited<typeof reportFonts>>) {
  const seed = createHash('sha256').update(version);
  for (const font of faces) seed.update(font.data);
  return async (url: string, poster: ReactElement) => {
    const name = seed.copy().update(JSON.stringify(poster, (key, value) => key === '_owner' ? undefined : value))
      .digest('hex') + '.png';
    const target = cache + '/' + name;
    let png = await readFile(target).catch(() => null);
    if (!png) {
      png = Buffer.from(await new ImageResponse(poster, { width: 1200, height: 630, fonts: faces }).arrayBuffer());
      await writeFile(target + '.tmp', png);
      await rename(target + '.tmp', target);
      rendered++;
    }
    if (png.readUInt32BE(0) !== 0x89504e47 || png.readUInt32BE(16) !== 1200 || png.readUInt32BE(20) !== 630) {
      throw Error('Invalid social poster: ' + url);
    }
    await writeFile(output + '/' + name, png);
    index[url] = name;
  };
}
const saveGame = renderer('big-games-png-v1', fonts);
const savePartner = renderer('teammates-png-v1', extended);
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
  if (view === 'view=ranked') {
    // Only the observed top-ten pairings, never a Cartesian product of filters.
    const seen = new Set<string>();
    for (const { match } of matches) {
      if (!match.opponent || !match.type) continue;
      const club = match.type === 'Club';
      const value = club ? match.season : match.year;
      if (!value) continue;
      const selection = new URLSearchParams({ team: match.type.toLowerCase(),
        period: (club ? 'season:' : 'year:') + value, q: match.opponent, view: 'ranked' });
      if (!seen.has(selection.toString())) selections.push(selection);
      seen.add(selection.toString());
    }
  }
  for (const filters of selections) for (const locale of siteLanguages) {
    const report = bigGameReport(entries, filters, locale);
    const social = bigGameSocial(report, locale);
    if (!social) continue;
    await saveGame(social.image.url, bigGamePoster(report, social.context, locale));
  }
}
const games = Object.keys(index).length;
console.log('Big Games posters: %d paths, %d rendered', games, rendered);
for (const partner of Object.keys(partners.players)) {
  for (const params of [new URLSearchParams({ partner }), new URLSearchParams({ view: 'pitch', partner })]) {
    const selection = teammateSelection(partners, params);
    if (!selection) continue; // Some partners have shared minutes but no starts together.
    for (const locale of siteLanguages) {
      await savePartner(teammatePreviewUrl(locale, selection), teammatePoster(locale, selection));
    }
  }
}
for (const selection of teammateSnapshots(partners)) {
  for (const locale of siteLanguages) {
    await savePartner(teammatePreviewUrl(locale, selection), teammatePoster(locale, selection));
  }
}
await writeFile('.open-next/posters.json', JSON.stringify(index));
console.log('Teammate posters: %d paths, %d total renders', Object.keys(index).length - games, rendered);
