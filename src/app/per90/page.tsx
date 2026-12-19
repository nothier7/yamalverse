import type { Metadata } from 'next';
import { buildPer90 } from '../lib/per90';
import { getMatchLog } from '../lib/queries/getMatchLog';
import Per90PageClient from './Per90PageClient';

const title = 'Lamine Yamal Goals & Assists per Game vs per 90';
const description = 'How often does Lamine Yamal score? Compare goals and assists per appearance with rates per 90 minutes, by season, year and competition.';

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
