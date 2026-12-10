import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { getMatchLog } from '../lib/queries/getMatchLog';
import MatchArchive from './MatchArchive';

const description = 'Browse Lamine Yamal’s Barcelona and Spain appearances, with scores, ratings, goals, assists and match-by-match stats.';
const title = 'Lamine Yamal Match Log';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/matches' },
  openGraph: { title, description, url: '/matches', images: ['/og-image.jpeg'] },
  twitter: { card: 'summary_large_image', title, description, images: ['/og-image.jpeg'] },
};

export const revalidate = 300;

export default async function MatchesPage() {
  const matches = await getMatchLog();
  return (
    <main className="mx-auto w-full max-w-4xl px-4 pb-16 pt-7 sm:px-6 sm:pt-11">
      <header className="mb-5 sm:mb-7">
        <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">Matches</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-300 sm:text-base">
          Lamine Yamal’s appearances for Barcelona and Spain, newest first.
        </p>
        <Link href="/big-games" className="mt-2 inline-block rounded-sm py-1 text-sm font-medium text-indigo-200 hover:underline focus-visible:outline-2 focus-visible:outline-indigo-300">
          Explore Big Games <span aria-hidden="true">→</span>
        </Link>
      </header>
      {matches === null ? (
        <p role="alert" className="rounded-xl border border-white/10 bg-slate-950/55 p-5 text-sm text-slate-300">
          The match log couldn’t be loaded. Try refreshing the page.
        </p>
      ) : (
        <Suspense fallback={<p role="status" className="text-sm text-slate-300">Loading matches…</p>}>
          <MatchArchive matches={matches} />
        </Suspense>
      )}
    </main>
  );
}
