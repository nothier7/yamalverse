import React from 'react';
import type { Metadata } from 'next';
import MotmPageClient from './MotmPageClient';
import { getMotmStats } from '../lib/queries/getMotmStats';
import { getStatsPeriods } from '../lib/queries/getStatsPeriods';
import { fallbackStatsPeriods } from '../lib/statsPeriods';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Lamine Yamal Man of the Match Awards',
  description:
    'Track Lamine Yamal man of the match awards across all competitions with season and year filters.',
  alternates: { canonical: '/motm' },
  openGraph: {
    title: 'Lamine Yamal MOTM Awards',
    description:
      'Track Lamine Yamal man of the match awards across all competitions with season and year filters.',
    url: '/motm',
    images: ['/og-image.jpeg'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Lamine Yamal MOTM Awards',
    description:
      'Track Lamine Yamal man of the match awards across all competitions with season and year filters.',
    images: ['/og-image.jpeg'],
  },
};

export default async function MotmPage() {
  const [stats, periods] = await Promise.all([getMotmStats(), getStatsPeriods()]);
  return <MotmPageClient initialStats={stats} periods={periods ?? fallbackStatsPeriods} />;
}
