import type { Metadata } from 'next';
import type { RecordMatch } from '../lib/recordMilestones';
import supabase from '../lib/supabaseClient';
import { recordGroups } from './recordsData';
import RecordsView from './RecordsView';

export const metadata: Metadata = {
  title: 'Lamine Yamal Records - Youngest Player Milestones - Yamalverse',
  description:
    'Discover Lamine Yamal records and milestones across La Liga, Champions League, and Spain national team competitions.',
  openGraph: {
    title: 'Lamine Yamal Records and Milestones',
    description:
      'Discover Lamine Yamal records and milestones across La Liga, Champions League, and Spain national team competitions.',
    url: 'https://yamalverse.com/records',
    images: ['/og-image.jpeg'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Lamine Yamal Records and Milestones',
    description:
      'Discover Lamine Yamal records and milestones across La Liga, Champions League, and Spain national team competitions.',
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
