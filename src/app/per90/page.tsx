import type { Metadata } from 'next';
import { buildPer90 } from '../lib/per90';
import { getMatchLog } from '../lib/queries/getMatchLog';
import Per90PageClient from './Per90PageClient';

const title = 'Lamine Yamal Goals & Assists per 90 Minutes';
const description = 'Compare Lamine Yamal’s goals, assists and combined output per 90 minutes by competition. Filter by season or year.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/per90' },
  openGraph: {
    title,
    description,
    url: '/per90',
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

export default async function Per90Page() {
  const matches = await getMatchLog();
  return <Per90PageClient stats={matches === null ? null : buildPer90(matches)} />;
}
