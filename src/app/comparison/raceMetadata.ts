import type { Metadata } from 'next';
import { racePath } from '../lib/careerRaceLabels';
import { ogAlternates, ogLocale, siteAlternates, type SiteLanguage } from '../lib/siteLanguages';
import { type Matchup } from '../lib/careerRace';
import { comparisonSocial, readRaceQuery, type RaceQuery } from '../lib/raceSocial';
import { getRaceSnapshot } from './raceData';

type PageInfo = { locale: SiteLanguage; rival: Matchup; title: string; description: string };

export async function raceMetadata(info: PageInfo, params: Promise<RaceQuery>): Promise<Metadata> {
  const { locale, rival, title, description } = info;
  const query = await params;
  const selection = readRaceQuery(query);
  const snapshot = await getRaceSnapshot(rival, selection);
  const alternates = siteAlternates(racePath(rival, 'en'), locale);
  const social = snapshot && comparisonSocial(snapshot.score, selection, rival, locale);
  const images = social ? [social.image] : ['/og-image.jpeg'];
  const summary = social?.summary ?? description;
  return {
    title, description, alternates,
    openGraph: {
      type: 'website', title, description: summary, siteName: 'Yamalverse',
      url: social?.url ?? alternates.canonical, images,
      locale: ogLocale[locale], alternateLocale: ogAlternates(locale),
    },
    twitter: { card: 'summary_large_image', title, description: summary, images },
  };
}
