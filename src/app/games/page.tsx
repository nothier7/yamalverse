import type { Metadata } from 'next';
import DailyGames from './DailyGames';

const title = 'Daily Football Games: Dead Ball, Missing Five & Blind Rank';
const description = 'Bend free kicks past the keeper, rebuild a Barcelona or Spain starting XI and blind rank five players. Free daily games and unlimited practice.';

export const metadata: Metadata = {
  title, description,
  alternates: { canonical: '/games' },
  openGraph: { title, description, url: '/games', images: ['/og-image.jpeg'] },
  twitter: { card: 'summary_large_image', title, description, images: ['/og-image.jpeg'] },
};

export default function GamesPage() {
  return (
    <main className="mx-auto w-full max-w-[70rem] px-3 pt-4 pb-16 text-white sm:px-6 md:max-w-[clamp(55rem,130svh,70rem)]">
      <DailyGames />
      <noscript>Turn on JavaScript to play the daily games.</noscript>
    </main>
  );
}
