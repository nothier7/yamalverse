import Link from 'next/link';
import type { Metadata } from 'next';
import { classifyBigGames, type BigGameMatch } from '../lib/bigGames';
import { getMatchLog } from '../lib/queries/getMatchLog';
import { rankingSnapshots } from './rankingSnapshots';
import BigGamesView from './BigGamesView';

const title = 'Lamine Yamal vs Big Teams: Goals, Assists & Ratings';
const description = 'Compare Lamine Yamal’s goals, assists and ratings against top-ranked opponents and in knockout matches for Barcelona and Spain.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/big-games' },
  openGraph: { title, description, url: '/big-games', images: ['/og-image.jpeg'] },
  twitter: { card: 'summary_large_image', title, description, images: ['/og-image.jpeg'] },
};

export default async function BigGamesPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [matches, query] = await Promise.all([getMatchLog(), searchParams]);
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (typeof value === 'string') params.set(key, value);
  }
  const rows: BigGameMatch[] = matches ?? [];

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-7 sm:px-6 sm:pt-11">
      <header className="mb-5 sm:mb-7">
        <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">Lamine Yamal vs big teams</h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
          His record against top-ranked opponents and in knockout games for Barcelona and Spain.
        </p>
        <nav className="mt-3 flex flex-wrap gap-x-5 text-sm font-medium text-indigo-200" aria-label="Related records">
          <Link href="/finals" className="py-2 hover:underline">Finals →</Link>
          <Link href="/knockouts" className="py-2 hover:underline">Knockout record →</Link>
          <Link href="/competitions" className="py-2 hover:underline">All competitions →</Link>
          <Link href="/top-right-lamine" className="py-2 hover:underline">Top Right Lamine →</Link>
        </nav>
      </header>
      {matches === null ? (
        <p role="alert" className="rounded-xl border border-white/10 bg-slate-950/55 p-5 text-sm text-slate-300">
          The match log couldn’t be loaded. Try refreshing the page.
        </p>
      ) : <BigGamesView entries={classifyBigGames(rows, rankingSnapshots)} params={params} />}
    </main>
  );
}
