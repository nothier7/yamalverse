import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { getMatchLog } from '../lib/queries/getMatchLog';
import DribbleExplorer from './DribbleExplorer';

const description = 'Browse Lamine Yamal’s best dribbling performances and compare his completed take-ons, success rate and dribbles per 90 by competition.';

export const metadata: Metadata = {
  title: 'Lamine Yamal Dribble Stats and Best Matches',
  description,
  alternates: { canonical: '/dribbles' },
  openGraph: {
    title: 'Lamine Yamal Dribble Stats',
    description,
    url: '/dribbles',
    images: ['/og-image.jpeg'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Lamine Yamal Dribble Stats',
    description,
    images: ['/og-image.jpeg'],
  },
};

export const revalidate = 300;

export default async function DribblesPage() {
  const matches = await getMatchLog();
  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-7 sm:px-6 sm:pt-11">
      <header className="mb-5 sm:mb-7">
        <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">Dribbles</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-300 sm:text-base">
          Lamine Yamal’s take-ons, from competition totals to his best games.{' '}
          <Link href="/fouls-drawn" className="font-medium text-indigo-200 hover:underline">
            Compare dribbles and fouls drawn by opponent →
          </Link>
        </p>
      </header>
      {matches === null ? (
        <p role="alert" className="rounded-xl border border-white/10 bg-slate-950/55 p-5 text-sm text-slate-300">
          The match log couldn’t be loaded. Try refreshing the page.
        </p>
      ) : (
        <Suspense fallback={<p role="status" className="text-sm text-slate-300">Loading dribble stats…</p>}>
          <DribbleExplorer matches={matches.map(({
            id, date, team, type, opponent, competition, season, year, result_score, minutes,
            take_ons_successful, take_ons_attempted,
          }) => ({
            id, date, team, type, opponent, competition, season, year, result_score, minutes,
            take_ons_successful, take_ons_attempted,
          }))} />
        </Suspense>
      )}
    </main>
  );
}
