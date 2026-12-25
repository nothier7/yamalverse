import type { Metadata } from 'next';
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
  const [matches, barcelona, spain, homeInsight] = await Promise.all([
    getMatchLog(),
    getAllTimeTeamStats({ label: 'Barcelona', type: 'Club' }),
    getAllTimeTeamStats({ label: 'Spain', type: 'International' }),
    getLatestHomeInsight(),
  ]);

  return (
    <HomeClient
      recentMatches={matches?.slice(-5).reverse() ?? null}
      snapshots={matches && buildSnapshots(matches)}
      initialCareerStats={{ barcelona, spain }}
      initialHomeInsight={homeInsight}
    />
  );
}
