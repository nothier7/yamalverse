import { ArrowUpRight, Trophy } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import TeamCrest from '../components/TeamCrest';
import { getHonourFinals } from './getHonourFinals';
import { getTeamTitleCount, type TeamName } from './honoursData';
import HonoursTimelineView from './HonoursTimelineView';
import { localeAlternates } from '../lib/locale';

const club = getTeamTitleCount('Barcelona');
const country = getTeamTitleCount('Spain');
const total = club + country;
const title = `Lamine Yamal Trophies: ${total} Titles for Barcelona & Spain`;
const summary = `Lamine Yamal has won ${total} team trophies: ${club} with Barcelona and ${country} with Spain.`;
const description = `${summary} See each title by season, the finals he played and his individual awards.`;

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

const TEAMS: TeamName[] = ['Barcelona', 'Spain'];
export const revalidate = 300;

export default async function HonoursPage() {
  const finals = await getHonourFinals();
  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-7 sm:px-6 sm:pt-11">
      <header className="mb-5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 sm:mb-7">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">Lamine Yamal trophies & awards</h1>
          <p className="mt-2 text-sm text-slate-300 sm:text-base">{summary} Individual awards are counted separately.</p>
        </div>
        <Link href="/records" className="inline-flex items-center gap-1 rounded-sm py-1 text-sm font-medium text-indigo-200 hover:underline focus-visible:outline-2 focus-visible:outline-indigo-300">
          Career records <ArrowUpRight aria-hidden="true" className="size-3.5" />
        </Link>
      </header>

      <section aria-labelledby="trophy-cabinet" className="mb-7 overflow-hidden rounded-xl border border-white/10 bg-slate-950/50 sm:mb-9">
        <div className="flex items-center gap-2 border-b border-white/10 px-3 py-3 sm:px-4">
          <Trophy aria-hidden="true" className="size-4 text-amber-200" />
          <h2 id="trophy-cabinet" className="font-semibold text-white">Trophy cabinet</h2>
          <Link href="/finals" className="ms-auto text-sm text-indigo-200 hover:underline">Stats in finals →</Link>
        </div>
        <dl className="grid grid-cols-2 divide-x divide-white/10">
          {TEAMS.map((team) => {
            const titles = getTeamTitleCount(team);
            return (
              <div key={team} className="px-3 py-3.5 sm:px-5 sm:py-5">
                <dt className="flex items-center gap-2 text-xs font-medium text-slate-300 sm:text-sm">
                  <TeamCrest team={team} size={28} className="size-6 sm:size-7" />
                  {team}
                </dt>
                <dd className="mt-1 flex items-baseline gap-1.5 text-xs text-slate-400">
                  <span className="text-2xl font-semibold tabular-nums text-amber-100 sm:text-3xl">{titles}</span>
                  {titles === 1 ? 'team title' : 'team titles'}
                </dd>
              </div>
            );
          })}
        </dl>
      </section>

      <HonoursTimelineView finals={finals} />
    </main>
  );
}
