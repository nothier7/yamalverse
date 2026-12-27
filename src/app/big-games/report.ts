import type { Metadata } from 'next';
import { cache } from 'react';
import { classifyBigGames } from '../lib/bigGames';
import { bigGameReport } from '../lib/bigGameReport';
import { bigGameSocial, type BigGameQuery } from '../lib/bigGameSocial';
import { bigGameSeasons, bigGameSeasonQuery } from '../lib/bigGameSeasons';
import { seasonPresentation } from './seasonText';
import { ogAlternates, ogLocale, siteAlternates, type SiteLanguage } from '../lib/siteLanguages';
import { getPerformanceLog } from '../lib/queries/getMatchLog';
import { rankingSnapshots } from './rankingSnapshots';

export const getBigGameReport = cache(async (query: string, locale: SiteLanguage) => {
  const matches = await getPerformanceLog();
  if (!matches) return null;
  const entries = classifyBigGames(matches, rankingSnapshots);
  const params = new URLSearchParams(query);
  const report = bigGameReport(entries, params, locale);
  return { ...report, comparison: bigGameSeasons(entries, report, params, locale) };
});

export async function bigGameMetadata(query: BigGameQuery, locale: SiteLanguage, title: string, description: string): Promise<Metadata> {
  const report = await getBigGameReport(bigGameSeasonQuery(query), locale);
  const comparison = report?.comparison;
  const caption = comparison?.expanded && comparison.comparable ? seasonPresentation(comparison, locale).caption : null;
  const social = comparison && caption ? {
    url: comparison.href, summary: caption,
    image: { url: comparison.image, alt: caption, width: 1200, height: 630, type: 'image/png' },
  } : report && bigGameSocial(report, locale);
  const alternates = siteAlternates('/big-games', locale);
  const images = social ? [social.image] : ['/og-image.jpeg'];
  const summary = social?.summary ?? description;
  return {
    title, description, alternates,
    openGraph: {
      type: 'website', title, description: summary, siteName: 'Yamalverse', images,
      url: social?.url ?? alternates.canonical,
      locale: ogLocale[locale], alternateLocale: ogAlternates(locale),
    },
    twitter: { title, description: summary, images, card: 'summary_large_image' },
  };
}
