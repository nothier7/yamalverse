import { ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { OPPONENT_PROFILES, buildOpponentRecords, rankOpponents } from '../lib/opponents';
import { getMatchLog } from '../lib/queries/getMatchLog';
import OpponentsClient from './ui/OpponentsClient';
import { localeAlternates } from '../lib/locale';

export const revalidate = 300;

const title = 'Lamine Yamal vs Opponents: Goals, Assists & Match History';
const description = 'Which opponents has Lamine Yamal faced most? Compare goals, assists and match results against Real Madrid, Atlético Madrid, PSG and more.';

export const metadata: Metadata = {
  title,
  description,
  alternates: localeAlternates('/opponents', 'en'),
  openGraph: {
    title,
    description,
    url: '/opponents',
    images: ['/og-image.jpeg'],
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    images: ['/og-image.jpeg'],
  },
};

export default async function Page() {
  const matches = await getMatchLog();
  const records = buildOpponentRecords(matches ?? [], 'all', 'all');
  const most = rankOpponents(records, '', 'appearances')[0]?.matches.length;
  const leaders = records.filter(record => record.matches.length === most);
  const names = new Intl.ListFormat('en').format(leaders.map(record => record.name));

  return (
    <main className="mx-auto w-full max-w-7xl px-4 pb-16 pt-8 sm:px-6 sm:pt-12 lg:px-8">
      <header className="mb-6 flex flex-col gap-4 sm:mb-8 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">Lamine Yamal vs opponents</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
            {most ? `Yamal’s most frequent ${leaders.length === 1 ? 'opponent is' : 'opponents are'} ${names} (${most} meetings${leaders.length > 1 ? ' each' : ''}). Compare his goals and assists against ${records.length} clubs and national teams.`
              : 'See how Lamine Yamal plays against each club and national team, match by match.'}
          </p>
        </div>
        <Link
          href="/big-games"
          aria-labelledby="opponents-big-games-label"
          aria-describedby="opponents-big-games-description"
          className="group flex items-center justify-between gap-4 rounded-lg border border-slate-600 bg-[#111635] px-4 py-2.5 transition-colors hover:border-indigo-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300 sm:w-fit md:shrink-0"
        >
          <span>
            <span id="opponents-big-games-label" className="block text-sm font-semibold text-white">Big Games</span>
            <span id="opponents-big-games-description" className="block text-xs text-slate-300">Ranked opponents and knockout games</span>
          </span>
          <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-indigo-200 group-hover:text-white" />
        </Link>
      </header>
      <nav aria-label="Head-to-head records" className="mb-5 flex flex-wrap items-center gap-x-5 gap-y-1 border-y border-white/10 py-2 text-sm">
        <h2 className="w-full font-semibold text-white sm:w-auto">Head-to-head</h2>
        <Link href="/opponents/compare" className="inline-flex min-h-10 items-center gap-1 font-semibold text-sky-200 hover:underline focus-visible:outline-2 focus-visible:outline-indigo-300">
          Compare opponents <ArrowRight aria-hidden className="size-4" />
        </Link>
        {OPPONENT_PROFILES.map(({ name, slug }) => (
          <Link key={slug} href={`/opponents/${slug}`}
            className="inline-flex min-h-9 items-center gap-1 rounded-sm font-medium text-indigo-200 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-indigo-300">
            {name}<ArrowRight aria-hidden="true" className="size-3.5" />
          </Link>
        ))}
      </nav>
      {matches === null ? (
        <p role="alert" className="rounded-xl border border-white/10 bg-slate-950/55 p-5 text-sm text-slate-300">
          The match log couldn’t be loaded. Try refreshing the page.
        </p>
      ) : <OpponentsClient matches={matches} />}
    </main>
  );
}
