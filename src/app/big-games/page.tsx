import type { Metadata } from 'next';
import { localeAlternates } from '../lib/locale';
import BigGamesPage, { type BigGamesPageProps } from './BigGamesPage';

const title = 'Lamine Yamal vs Big Teams: Goals, Assists & Ratings';
const description = 'Compare Lamine Yamal’s goals, assists and ratings against top-ranked opponents and in knockout matches for Barcelona and Spain.';

export const metadata: Metadata = {
  title,
  description,
  alternates: localeAlternates('/big-games', 'en'),
  openGraph: { locale: 'en_US', alternateLocale: 'es_ES', title, description, url: '/big-games', images: ['/og-image.jpeg'] },
  twitter: { card: 'summary_large_image', title, description, images: ['/og-image.jpeg'] },
};

export default function Page(props: BigGamesPageProps) {
  return <BigGamesPage {...props} locale="en" />;
}
