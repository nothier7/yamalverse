import type { Metadata } from 'next';
import TeamStatsPage from '../components/team-stats/TeamStatsPage';

const description = 'Compare Lamine Yamal’s Spain stats by year and see his World Cup, EURO, and Nations League record.';

export const metadata: Metadata = {
  title: 'Lamine Yamal Spain Stats and Year Comparisons',
  description,
  alternates: { canonical: '/international' },
  openGraph: {
    title: 'Lamine Yamal Spain National Team Stats',
    description,
    url: '/international',
    images: ['/og-image.jpeg'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Lamine Yamal Spain National Team Stats',
    description,
    images: ['/og-image.jpeg'],
  },
};

export const revalidate = 300;

export default function InternationalPage() {
  return <TeamStatsPage scope="International" />;
}
