import type { Metadata } from 'next';
import { getMatchLog } from '../lib/queries/getMatchLog';
import RecordsView from './RecordsView';

const title = 'Lamine Yamal Records & Youngest Player Milestones';
const description = 'Track Lamine Yamal’s next goals, assists and appearance milestones and see the ages and matches behind his youngest-player records for Barcelona and Spain.';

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
