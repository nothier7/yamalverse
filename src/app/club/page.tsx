import type { Metadata } from 'next';
import TeamStatsPage from '../components/team-stats/TeamStatsPage';

export const metadata: Metadata = {
  title: 'Lamine Yamal Barcelona Stats and Season Comparisons',
  description:
    'Track Lamine Yamal FC Barcelona stats, including La Liga, Champions League, and Copa del Rey goals, assists, and appearances.',
  alternates: { canonical: '/club' },
  openGraph: {
    title: 'Lamine Yamal Club Stats',
    description:
      'Track Lamine Yamal FC Barcelona stats, including La Liga, Champions League, and Copa del Rey goals, assists, and appearances.',
    url: '/club',
    images: ['/og-image.jpeg'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Lamine Yamal Club Stats',
    description:
      'Track Lamine Yamal FC Barcelona stats, including La Liga, Champions League, and Copa del Rey goals, assists, and appearances.',
    images: ['/og-image.jpeg'],
  },
};

export const revalidate = 300;

export default function ClubPage() {
  return <TeamStatsPage scope="Club" />;
}
