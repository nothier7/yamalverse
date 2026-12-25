import type { Metadata } from 'next';
import { localeAlternates } from '../lib/locale';
import CompetitionIndex from './CompetitionIndex';

const title = 'Lamine Yamal Stats by Competition';
const description = 'Compare Lamine Yamal’s Barcelona and Spain appearances, goals and assists by competition, from La Liga to the World Cup.';
const url = '/competitions';
const images = ['/og-image.jpeg'];
export const metadata: Metadata = { title, description, alternates: localeAlternates(url, 'en'),
  openGraph: { title, description, url, images, locale: 'en_US', alternateLocale: 'es_ES' },
  twitter: { card: 'summary_large_image', title, description, images } };
export const revalidate = 300;

export default function Competitions() {
  return <CompetitionIndex locale="en" />;
}
