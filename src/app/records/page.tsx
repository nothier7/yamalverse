import type { Metadata } from 'next';
import type { RecordMatch } from '../lib/recordMilestones';
import supabase from '../lib/supabaseClient';
import { recordGroups } from './recordsData';
import RecordsView from './RecordsView';

const title = 'Lamine Yamal Records & Youngest Player Milestones';
const description = 'See the ages and matches behind Lamine Yamal’s youngest-player records in La Liga, the Champions League and for Spain.';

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

const fixtureDates = [...new Set(recordGroups.flatMap(({ entries }) =>
  entries.flatMap(({ event }) => event.kind === 'fixture' ? [event.date] : [])))];

export default async function RecordsPage() {
  const { data, error } = await supabase
    .from('yamal_matches')
    .select('id,date,team,opponent,competition')
    .in('date', fixtureDates)
    .returns<RecordMatch[]>();

  if (error) console.error('Error loading record fixtures:', error.message);

  return <RecordsView matches={data ?? []} />;
}
