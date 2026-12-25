import type { Metadata } from 'next';
import { localeAlternates } from '../lib/locale';
import RacePage, { type RacePageProps } from '../comparison/RacePage';

const title = 'Lamine Yamal vs Lionel Messi: Same Age & Same Games';
const description = 'Compare Yamal and Messi at the exact same age or after the same number of matches. Explore goals, assists, playing time and milestones for Barça and country.';
const url = '/yamal-vs-messi';
const images = ['/og-image.jpeg'];
export const metadata: Metadata = {
  title, description, alternates: localeAlternates(url, 'en'),
  openGraph: {title,description,url,images,locale:'en_US',alternateLocale:'es_ES'},
  twitter: {card:'summary_large_image',title,description,images},
};

export default function Page({searchParams}: RacePageProps) {
  return <RacePage rival="messi" searchParams={searchParams} locale="en" />;
}
