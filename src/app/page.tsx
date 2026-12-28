import type { Metadata } from 'next';
import { getMatchday } from './lib/queries/getMatchday';
import HomeClient from './components/HomeClient';
import { getLatestHomeInsight } from './lib/ai-insights/getLatestHomeInsight';
import { getAllTimeTeamStats } from './lib/queries/getAllTimeTeamStats';
import { getMatchLog } from './lib/queries/getMatchLog';
import { buildSnapshots } from './lib/seasonSnapshot';
import { localeAlternates } from './lib/locale';

const title = 'Lamine Yamal Career Stats, Goals & Assists';
const description = 'See Lamine Yamal’s career goals, assists and appearances for Barcelona and Spain, plus his latest matches and stats by season or year.';

export const metadata: Metadata = {
  title: { absolute: `${title} | Yamalverse` },
  description,
  alternates: localeAlternates('/', 'en'),
  openGraph: {
    title,
    description,
    url: '/',
    siteName: 'Yamalverse',
    images: [
      {
        url: '/og-image.jpeg',
        width: 1200,
        height: 630,
        alt: 'Yamalverse',
      },
    ],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    images: ['/og-image.jpeg'],
  },
};

export const revalidate = 300;

export default async function HomePage() {
  // The Worker overlays verified news on the archive form guide. Keep a
  // real, non-expiring baseline for both HTML and client navigations.
  const archiveOnly = process.env.NEXT_PUBLIC_HOSTING_PLATFORM === 'cloudflare'
    && process.env.NEXT_PHASE === 'phase-production-build';
  const [matches, barcelona, spain, homeInsight, matchday] = await Promise.all([
    getMatchLog(),
    getAllTimeTeamStats({ label: 'Barcelona', type: 'Club' }),
    getAllTimeTeamStats({ label: 'Spain', type: 'International' }),
    archiveOnly ? null : getLatestHomeInsight(),
    getMatchday(),
  ]);

  return (
    <HomeClient
      matches={matches}
      matchday={matchday}
      snapshots={matches && buildSnapshots(matches)}
      initialCareerStats={{ barcelona, spain }}
      initialHomeInsight={homeInsight}
    />
  );
}
