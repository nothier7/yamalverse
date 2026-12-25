import type { Metadata } from 'next';
import RacePage, { type RacePageProps } from '../comparison/RacePage';
import { localeAlternates } from '../lib/locale';

const title = 'Yamal vs Messi vs Ronaldo: Same Age & Same Games';
const description = 'Compare Lamine Yamal, Lionel Messi and Cristiano Ronaldo at the same age or after the same number of games. See goals, assists, minutes and per-90 rates.';
const url = '/yamal-vs-messi-vs-ronaldo';
const images = ['/og-image.jpeg'];

export const metadata: Metadata = {
  title, description, alternates: localeAlternates(url, 'en'),
  openGraph: { title, description, url, images, locale: 'en_US', alternateLocale: 'es_ES' },
  twitter: { card: 'summary_large_image', title, description, images },
};

export default function Page({ searchParams }: RacePageProps) {
  return <RacePage rival="both" searchParams={searchParams} locale="en" />;
}
