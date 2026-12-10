import { ArrowUpRight, Trophy } from 'lucide-react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { getTeamCrest } from '../components/teamCrests';
import { getHonourFinals } from './getHonourFinals';
import { getTeamTitleCount, type TeamName } from './honoursData';
import HonoursTimelineView from './HonoursTimelineView';

const description = 'Browse Lamine Yamal’s Barcelona and Spain trophies and individual awards by year, with official sources and match links.';

export const metadata: Metadata = {
  title: 'Lamine Yamal Honours and Awards',
  description,
  alternates: { canonical: '/honours' },
  openGraph: {
    title: 'Lamine Yamal Honours and Awards',
    description,
    url: '/honours',
    images: ['/og-image.jpeg'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Lamine Yamal Honours and Awards',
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
          <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">Honours</h1>
          <p className="mt-2 text-sm text-slate-300 sm:text-base">Lamine Yamal’s team trophies and individual awards.</p>
        </div>
        <Link href="/records" className="inline-flex items-center gap-1 rounded-sm py-1 text-sm font-medium text-indigo-200 hover:underline focus-visible:outline-2 focus-visible:outline-indigo-300">
          Career records <ArrowUpRight aria-hidden="true" className="size-3.5" />
        </Link>
      </header>

      <section aria-labelledby="trophy-cabinet" className="mb-7 overflow-hidden rounded-xl border border-white/10 bg-slate-950/50 sm:mb-9">
        <div className="flex items-center gap-2 border-b border-white/10 px-3 py-3 sm:px-4">
          <Trophy aria-hidden="true" className="size-4 text-amber-200" />
          <h2 id="trophy-cabinet" className="font-semibold text-white">Trophy cabinet</h2>
        </div>
        <dl className="grid grid-cols-2 divide-x divide-white/10">
          {TEAMS.map((team) => {
            const crest = getTeamCrest(team);
            const titles = getTeamTitleCount(team);
            return (
              <div key={team} className="px-3 py-3.5 sm:px-5 sm:py-5">
                <dt className="flex items-center gap-2 text-xs font-medium text-slate-300 sm:text-sm">
                  {crest ? (
                    <Image src={crest} alt="" width={28} height={28} unoptimized={crest.startsWith('https://')}
                      className="size-6 shrink-0 object-contain sm:size-7" />
                  ) : null}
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
