import type { Metadata } from 'next';
import { getMatchLog } from '../lib/queries/getMatchLog';
import ProgressionPageClient from './ProgressionPageClient';

export const metadata: Metadata = {
  title: 'Lamine Yamal Career Progression and Match Stats',
  description:
    'Follow Lamine Yamal career progression with a match-by-match timeline of goals, assists, and contributions.',
  alternates: { canonical: '/progression' },
  openGraph: {
    title: 'Lamine Yamal Career Progression',
    description:
      'Follow Lamine Yamal career progression with a match-by-match timeline of goals, assists, and contributions.',
    url: '/progression',
    images: ['/og-image.jpeg'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Lamine Yamal Career Progression',
    description:
      'Follow Lamine Yamal career progression with a match-by-match timeline of goals, assists, and contributions.',
    images: ['/og-image.jpeg'],
  },
};

export default async function ProgressionPage() {
  const matches = await getMatchLog();
  return <ProgressionPageClient matches={matches} />;
}
