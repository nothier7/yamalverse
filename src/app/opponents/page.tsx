import type { Metadata } from 'next';
import Link from 'next/link';
import { getMatchLog } from '../lib/queries/getMatchLog';
import OpponentsClient from './ui/OpponentsClient';

const description = 'Explore Lamine Yamal’s goals, assists and match history against club and international opponents.';

export const metadata: Metadata = {
  title: 'Lamine Yamal vs Opponents - Goals, Assists and Match History',
  description,
  openGraph: {
    title: 'Lamine Yamal vs Opponents',
    description,
    url: 'https://yamalverse.com/opponents',
    images: ['/og-image.jpeg'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Lamine Yamal vs Opponents',
    description,
    images: ['/og-image.jpeg'],
  },
};

export default async function Page() {
  const matches = await getMatchLog();

  return (
    <main className="mx-auto w-full max-w-7xl px-4 pb-16 pt-8 sm:px-6 sm:pt-12 lg:px-8">
      <header className="mb-6 sm:mb-8">
        <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">Opponents</h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
          See how Lamine Yamal plays against each club and national team, match by match.
        </p>
        <Link href="/big-games" className="mt-2 inline-block rounded-sm py-1 text-sm font-medium text-indigo-200 hover:underline focus-visible:outline-2 focus-visible:outline-indigo-300">
          Stats against big teams and in knockout games <span aria-hidden="true">→</span>
        </Link>
      </header>
      {matches === null ? (
        <p role="alert" className="rounded-xl border border-white/10 bg-slate-950/55 p-5 text-sm text-slate-300">
          The match log couldn’t be loaded. Try refreshing the page.
        </p>
      ) : <OpponentsClient matches={matches} />}
    </main>
  );
}
