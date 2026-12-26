import { ArrowRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import AIInsightCard from './AIInsightCard';
import AllTimeCareerSection from './AllTimeCareerSection';
import RecentFormSection, { LatestMatch } from './RecentFormSection';
import SeasonSnapshot from './SeasonSnapshot';
import type { HomeInsightViewModel } from '../lib/ai-insights/getLatestHomeInsight';
import type { TeamCareerStats } from '../lib/queries/getAllTimeTeamStats';
import type { RecentMatchRow } from '../lib/queries/getRecentMatches';
import type { SnapshotPeriod } from '../lib/seasonSnapshot';

type HomeClientProps = {
  recentMatches: RecentMatchRow[] | null;
  snapshots: SnapshotPeriod[] | null;
  initialCareerStats: {
    barcelona: TeamCareerStats | null;
    spain: TeamCareerStats | null;
  };
  initialHomeInsight: HomeInsightViewModel | null;
};

export default function HomeClient({
  recentMatches,
  snapshots,
  initialCareerStats: careerStats,
  initialHomeInsight,
}: HomeClientProps) {
  const recentError = recentMatches === null ? 'Could not load the latest match.' : null;

  return (
    <main className="relative z-10 flex flex-col gap-10 px-4 pt-6 pb-14 text-white sm:gap-14 sm:px-6 sm:pt-10 lg:px-12">
      <div className="mx-auto grid w-full max-w-6xl gap-6">
        <header className="grid gap-4 rounded-2xl border border-white/10 bg-[#111635] p-4
          sm:gap-6 sm:p-6 md:grid-cols-[minmax(0,1fr)_minmax(17rem,2fr)] md:items-center
          lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <div className="flex min-w-0 items-center gap-4 sm:gap-5">
            <Image src="/yamal-logo.png" alt="" width={112} height={112} loading="eager"
              sizes="(min-width: 640px) 96px, 72px" className="size-[72px] shrink-0 object-contain sm:size-24" />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold tracking-[0.16em] text-indigo-200 uppercase">Player tracker</p>
              <h1 className="mt-1 text-3xl leading-[1.05] font-semibold tracking-tight text-white sm:text-4xl lg:text-5xl">
                Lamine Yamal
              </h1>
              <p className="mt-2 text-sm text-slate-300">Barcelona · Spain</p>
            </div>
          </div>
          <LatestMatch match={recentMatches?.[0]} loading={false} error={recentError} />
        </header>

        <SeasonSnapshot periods={snapshots} />
        <nav aria-label="Discover match records" className="flex flex-wrap items-center gap-x-6 text-sm font-medium text-indigo-200">
          <Link href="/seasons" className="py-2 hover:underline">By season</Link>
          <Link href="/playmaking" className="py-2 hover:underline">Playmaking</Link>
          <Link href="/passing" className="py-2 hover:underline">Passing</Link>
          <Link href="/defense" className="py-2 hover:underline">Defense</Link>
          <Link href="/calendar" className="py-2 hover:underline">Match calendar</Link>
          <Link href="/stat-cards" className="py-2 hover:underline">Stat cards</Link>
          <Link href="/dribbles" className="py-2 hover:underline">Dribbles</Link>
          <Link href="/coverage" className="py-2 hover:underline">Data coverage</Link>
          <Link href="/shooting" className="py-2 hover:underline">Shooting</Link>
          <Link href="/shooting/xg-xa" className="py-2 hover:underline">xG &amp; xA</Link>
          <Link href="/fouls-drawn" className="py-2 hover:underline">Fouls drawn</Link>
          <Link href="/records#milestone-countdown" className="py-2 hover:underline">Next milestones</Link>
          <Link href="/yamal-vs-messi" className="py-2 hover:underline">Yamal vs Messi</Link>
          <Link href="/yamal-vs-ronaldo" className="py-2 hover:underline">Yamal vs Ronaldo</Link>
          <Link href="/yamal-vs-messi-vs-ronaldo" className="py-2 hover:underline">Yamal vs Messi vs Ronaldo</Link>
          <Link href="/top-right-lamine" className="py-2 hover:underline">Top Right Lamine</Link>
          <Link href="/insights" className="py-2 hover:underline">Yamalverse Insights →</Link>
          <Link href="/competitions" className="py-2 hover:underline">Competitions</Link>
          <Link href="/finals" className="py-2 hover:underline">Finals</Link>
          <Link href="/knockouts" className="py-2 hover:underline">Knockouts</Link>
        </nav>

        <Link
          href="/big-games"
          aria-labelledby="home-big-games-label"
          aria-describedby="home-big-games-description"
          className="group flex items-center justify-between gap-3 rounded-xl border border-slate-600 bg-[#111635] px-4 py-3.5 transition-colors hover:border-indigo-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300 sm:px-5"
        >
          <div>
            <h2 id="home-big-games-label" className="font-semibold text-white">Yamal vs. top teams</h2>
            <p id="home-big-games-description" className="mt-0.5 text-sm text-slate-300">
              Compare his big-game performances with the rest of his matches.
            </p>
          </div>
          <ArrowRight aria-hidden="true" className="size-5 shrink-0 text-indigo-200 group-hover:text-white" />
        </Link>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
          <RecentFormSection matches={recentMatches?.slice(1) ?? []} loading={false} error={recentError} />
          <AIInsightCard insight={initialHomeInsight} recent={recentMatches ?? []} />
        </div>
      </div>

      <AllTimeCareerSection
        barcelona={careerStats.barcelona}
        spain={careerStats.spain}
        loading={false}
        error={!careerStats.barcelona && !careerStats.spain ? 'Career stats are unavailable.' : null}
      />

      <section className="mx-auto w-full max-w-6xl space-y-4">
        <div>
          <h2 className="text-2xl font-semibold">Explore his career</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <Link
            href="/per90"
            className="group relative overflow-hidden rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur transition hover:border-indigo-200/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 via-transparent to-transparent opacity-0 transition group-hover:opacity-100" />
            <div className="relative space-y-2">
              <h3 className="text-lg font-semibold text-white">Per 90 Dashboard</h3>
              <p className="text-sm text-neutral-200/75">
                Compare his output per 90 minutes across competitions.
              </p>
              <span className="text-xs font-semibold text-indigo-200/80">
                View per 90 stats →
              </span>
            </div>
          </Link>

          <Link
            href="/opponents"
            className="group relative overflow-hidden rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur transition hover:border-indigo-200/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 via-transparent to-transparent opacity-0 transition group-hover:opacity-100" />
            <div className="relative space-y-2">
              <h3 className="text-lg font-semibold text-white">Opponent Matchups</h3>
              <p className="text-sm text-neutral-200/75">
                See his record against each club and national team.
              </p>
              <span className="text-xs font-semibold text-indigo-200/80">
                Explore matchups →
              </span>
            </div>
          </Link>

          <Link
            href="/honours"
            className="group relative overflow-hidden rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur transition hover:border-indigo-200/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 via-transparent to-transparent opacity-0 transition group-hover:opacity-100" />
            <div className="relative space-y-2">
              <h3 className="text-lg font-semibold text-white">Milestones &amp; Honours</h3>
              <p className="text-sm text-neutral-200/75">
                Track trophies, awards, and milestone appearances as his career accelerates.
              </p>
              <span className="text-xs font-semibold text-indigo-200/80">
                Review accolades →
              </span>
            </div>
          </Link>
        </div>
      </section>
    </main>
  );
}
