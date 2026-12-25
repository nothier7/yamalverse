import type { Metadata } from 'next';
import { racePath } from '../lib/careerRaceLabels';
import { localeAlternates, type Locale } from '../lib/locale';
import { type Matchup } from '../lib/careerRace';
import { comparisonSocial, readRaceQuery, type RaceQuery } from '../lib/raceSocial';
import { getRaceSnapshot } from './raceData';

type PageInfo = { locale: Locale; rival: Matchup; title: string; description: string };

export async function raceMetadata(info: PageInfo, params: Promise<RaceQuery>): Promise<Metadata> {
  const { locale, rival, title, description } = info;
  const query = await params;
  const selection = readRaceQuery(query);
  const snapshot = await getRaceSnapshot(rival, selection);
  const alternates = localeAlternates(racePath(rival, 'en'), locale);
  const social = snapshot && comparisonSocial(snapshot.score, selection, rival, locale);
  const images = social ? [social.image] : ['/og-image.jpeg'];
  const es = locale === 'es';
  const summary = social?.summary ?? description;
  return {
    title, description, alternates,
    openGraph: {
      type: 'website', title, description: summary, siteName: 'Yamalverse',
      url: social?.url ?? alternates.canonical, images,
      locale: es ? 'es_ES' : 'en_US', alternateLocale: es ? 'en_US' : 'es_ES',
    },
    twitter: { card: 'summary_large_image', title, description: summary, images },
  };
}
