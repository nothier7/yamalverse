import React from 'react';
import type { Metadata } from 'next';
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

export default function Per90Page() {
  return <Per90PageClient />;
}
