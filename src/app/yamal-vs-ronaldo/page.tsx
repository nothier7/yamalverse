import type { Metadata } from 'next';
import { localeAlternates } from '../lib/locale';
import RacePage, { type RacePageProps } from '../comparison/RacePage';

const title = 'Lamine Yamal vs Cristiano Ronaldo: Same Age & Same Games';
const description = 'Compare Lamine Yamal and Cristiano Ronaldo at the same age or after the same number of games. See goals, assists, minutes and milestones for club and country.';
const url = '/yamal-vs-ronaldo';
const images = ['/og-image.jpeg'];
export const metadata: Metadata = {
  title, description, alternates: localeAlternates(url, 'en'),
  openGraph: {title,description,url,images,locale:'en_US',alternateLocale:'es_ES'},
  twitter: {card:'summary_large_image',title,description,images},
};

export default function Page({searchParams}: RacePageProps) {
  return <RacePage rival="ronaldo" searchParams={searchParams} locale="en" />;
}
