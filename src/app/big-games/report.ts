import type { Metadata } from 'next';
import { cache } from 'react';
import { classifyBigGames } from '../lib/bigGames';
import { bigGameReport } from '../lib/bigGameReport';
import { bigGameQuery, bigGameSocial, type BigGameQuery } from '../lib/bigGameSocial';
import { ogAlternates, ogLocale, siteAlternates, type SiteLanguage } from '../lib/siteLanguages';
import { getPerformanceLog } from '../lib/queries/getMatchLog';
import { rankingSnapshots } from './rankingSnapshots';

export const getBigGameReport = cache(async (query: string, locale: SiteLanguage) => {
  const matches = await getPerformanceLog();
  if (!matches) return null;
  return bigGameReport(classifyBigGames(matches, rankingSnapshots), new URLSearchParams(query), locale);
});

export async function bigGameMetadata(query: BigGameQuery, locale: SiteLanguage, title: string, description: string): Promise<Metadata> {
  const report = await getBigGameReport(bigGameQuery(query), locale);
  const social = report && bigGameSocial(report, locale);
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
