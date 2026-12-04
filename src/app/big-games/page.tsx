import type { Metadata } from 'next';
import { classifyBigGames, type BigGameMatch } from '../lib/bigGames';
import { getMatchLog } from '../lib/queries/getMatchLog';
import { rankingSnapshots } from './rankingSnapshots';
import BigGamesView from './BigGamesView';

const description = 'Lamine Yamal’s record against top-ranked teams and in knockout games for Barcelona and Spain. Browse goals, assists, minutes and match results by season or year.';

export const metadata: Metadata = {
  title: 'Lamine Yamal vs Big Teams: Goals, Assists and Big-Game Stats',
  description,
  alternates: { canonical: '/big-games' },
  openGraph: { title: 'Lamine Yamal vs Big Teams', description, url: '/big-games', images: ['/og-image.jpeg'] },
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
      </header>
      {matches === null ? (
        <p role="alert" className="rounded-xl border border-white/10 bg-slate-950/55 p-5 text-sm text-slate-300">
          The match log couldn’t be loaded. Try refreshing the page.
        </p>
      ) : <BigGamesView entries={classifyBigGames(rows, rankingSnapshots)} params={params} />}
    </main>
  );
}
