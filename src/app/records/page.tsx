import type { Metadata } from 'next';
import { getMatchLog } from '../lib/queries/getMatchLog';
import RecordsView, { milestoneCount } from './RecordsView';

const title = 'Lamine Yamal Records & Youngest Player Milestones';
const description = `Explore ${milestoneCount} Lamine Yamal milestones, from his Barcelona debut to his EURO and World Cup wins with Spain. See exact ages, match stats and sources.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/records' },
  openGraph: {
    title,
    description,
    url: '/records',
    images: ['/og-image.jpeg'],
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    images: ['/og-image.jpeg'],
  },
};

export const revalidate = 300;

export default async function RecordsPage() {
  const matches = await getMatchLog();
  return <RecordsView matches={matches ?? []} />;
}
