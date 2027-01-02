import { ArrowUpRight } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getMatchLog } from '../lib/queries/getMatchLog';
import { buildHonoursTimeline } from './honoursTimeline';
import TrophyCabinet from './TrophyCabinet';
import { getTeamTitleCount, honours } from './honoursData';
import { awardTotals } from './honourGroups';
import HonoursTimelineView from './HonoursTimelineView';
import { localeAlternates } from '../lib/locale';

const club = getTeamTitleCount('Barcelona');
const country = getTeamTitleCount('Spain');
const total = club + country;
const { wins, selection } = awardTotals(honours);
const title = `Lamine Yamal Trophies: ${total} Titles & ${wins} Individual Awards`;
const summary = `Lamine Yamal has won ${total} team trophies: ${club} with Barcelona and ${country} with Spain.`;
const description = `${summary} He also has ${wins} individual awards. See every win by season and year, plus ${selection} team selections.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: localeAlternates('/honours', 'en'),
  openGraph: {
    title,
    description,
    url: '/honours',
    images: ['/og-image.jpeg'],
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    images: ['/og-image.jpeg'],
  },
};

export const revalidate = 300;

export default async function HonoursPage() {
  const timeline = buildHonoursTimeline(honours, await getMatchLog() ?? []);
  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-7 sm:px-6 sm:pt-11">
      <header className="mb-5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 sm:mb-7">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">Lamine Yamal trophies & individual awards</h1>
          <p className="mt-2 text-sm text-slate-300 sm:text-base">{summary} He also has <strong className="text-amber-100">{wins} individual awards</strong>.</p>
          <a href="#individual-awards" className="mt-1 inline-flex min-h-9 items-center text-sm font-medium text-indigo-200 hover:underline focus-visible:outline-2 focus-visible:outline-indigo-300">
            Individual awards by season and year ↓
          </a>
        </div>
        <Link href="/records" className="inline-flex items-center gap-1 rounded-sm py-1 text-sm font-medium text-indigo-200 hover:underline focus-visible:outline-2 focus-visible:outline-indigo-300">
          Career records <ArrowUpRight aria-hidden="true" className="size-3.5" />
        </Link>
      </header>

      <TrophyCabinet locale="en" summary={summary} />
      <HonoursTimelineView timeline={timeline} locale="en" />
    </main>
  );
}
