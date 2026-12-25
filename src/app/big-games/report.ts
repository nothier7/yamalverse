import type { Metadata } from 'next';
import { cache } from 'react';
import { classifyBigGames } from '../lib/bigGames';
import { bigGameReport } from '../lib/bigGameReport';
import { bigGameQuery, bigGameSocial, type BigGameQuery } from '../lib/bigGameSocial';
import { localeAlternates, type Locale } from '../lib/locale';
import { getPerformanceLog } from '../lib/queries/getMatchLog';
import { rankingSnapshots } from './rankingSnapshots';

export const getBigGameReport = cache(async (query: string, locale: Locale) => {
  const matches = await getPerformanceLog();
  if (!matches) return null;
  return bigGameReport(classifyBigGames(matches, rankingSnapshots), new URLSearchParams(query), locale);
});

export async function bigGameMetadata(query: BigGameQuery, locale: Locale, title: string, description: string): Promise<Metadata> {
  const report = await getBigGameReport(bigGameQuery(query), locale);
  const social = report && bigGameSocial(report, locale);
  const es = locale === 'es';
  const alternates = localeAlternates('/big-games', locale);
  const images = social ? [social.image] : ['/og-image.jpeg'];
  const summary = social?.summary ?? description;
  return {
    title, description, alternates,
    openGraph: {
      type: 'website', title, description: summary, siteName: 'Yamalverse', images,
      url: social?.url ?? alternates.canonical,
      locale: es ? 'es_ES' : 'en_US', alternateLocale: es ? 'en_US' : 'es_ES',
    },
    twitter: { title, description: summary, images, card: 'summary_large_image' },
  };
}
