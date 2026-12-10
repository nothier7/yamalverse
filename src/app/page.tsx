import type { Metadata } from 'next';
import HomeClient from './components/HomeClient';
import WorldCupConfetti from './components/WorldCupConfetti';
import { getLatestHomeInsight } from './lib/ai-insights/getLatestHomeInsight';
import { getAllTimeTeamStats } from './lib/queries/getAllTimeTeamStats';
import { getRecentMatches } from './lib/queries/getRecentMatches';

const title = 'Lamine Yamal Career Stats, Goals & Assists';
const description = 'See Lamine Yamal’s career goals, assists and appearances for Barcelona and Spain, plus his latest matches and stats by season or year.';

export const metadata: Metadata = {
  title: { absolute: `${title} | Yamalverse` },
  description,
  alternates: { canonical: '/' },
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

export const revalidate = 21600;

export default async function HomePage() {
  const [recentMatches, barcelona, spain, homeInsight] = await Promise.all([
    getRecentMatches(5),
    getAllTimeTeamStats({ label: 'Barcelona', type: 'Club' }),
    getAllTimeTeamStats({ label: 'Spain', type: 'International' }),
    getLatestHomeInsight(),
  ]);

  return (
    <>
      <WorldCupConfetti />
      <HomeClient
        initialRecentMatches={recentMatches}
        initialCareerStats={{ barcelona, spain }}
        initialHomeInsight={homeInsight}
      />
    </>
  );
}
