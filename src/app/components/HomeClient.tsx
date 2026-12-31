import Link from 'next/link';
import { ArrowRight, Gamepad2 } from 'lucide-react';
import AIInsightCard from './AIInsightCard';
import AllTimeCareerSection from './AllTimeCareerSection';
import FeaturedComparison from './FeaturedComparison';
import MatchdayHeader from './MatchdayHeader';
import HomeFeatures from './HomeFeatures';
import RecentFormSection from './RecentFormSection';
import SeasonSnapshot from './SeasonSnapshot';
import type { HomeInsightViewModel } from '../lib/ai-insights/getLatestHomeInsight';
import type { TeamCareerStats } from '../lib/queries/getAllTimeTeamStats';
import type { MatchLogRow } from '../lib/queries/getMatchLog';
import type { Matchday } from '../lib/queries/getMatchday';
import type { SnapshotPeriod } from '../lib/seasonSnapshot';

type HomeClientProps = {
  matches: MatchLogRow[] | null;
  matchday: Matchday;
  snapshots: SnapshotPeriod[] | null;
  initialCareerStats: {
    barcelona: TeamCareerStats | null;
    spain: TeamCareerStats | null;
  };
  initialHomeInsight: HomeInsightViewModel | null;
};

export default function HomeClient({
  matches,
  matchday,
  snapshots,
  initialCareerStats: careerStats,
  initialHomeInsight,
}: HomeClientProps) {
  const recentMatches = matches?.slice(-5).reverse() ?? null;
  const recentError = recentMatches === null ? 'Could not load the latest match.' : null;

  return (
    <main className="relative z-10 flex flex-col gap-10 px-4 pt-6 pb-14 text-white sm:gap-14 sm:px-6 sm:pt-10 lg:px-12">
      <div className="mx-auto grid w-full max-w-6xl gap-6">
        <MatchdayHeader data={matchday} matches={matches ?? []} lang="en" insight={initialHomeInsight} />
        <FeaturedComparison matches={matches ?? []} lang="en" />
        <Link href="/games" prefetch={false}
          className="group flex min-h-12 items-center gap-3 border-y border-white/10 py-3 text-sm text-teal-200 hover:text-white">
          <Gamepad2 aria-hidden className="size-5 shrink-0" />
          <span className="font-semibold">Daily football games</span>
          <span className="hidden text-slate-300 sm:inline">Bend a free kick, rebuild a starting XI or rank five players blind.</span>
          <ArrowRight aria-hidden className="ml-auto size-4 motion-safe:transition-transform group-hover:translate-x-1" />
        </Link>
        <SeasonSnapshot periods={snapshots} />
        <HomeFeatures matches={matches ?? []} lang="en">
          <Link prefetch={false} href="/stats">Explore all stats</Link>
          <Link prefetch={false} href="/on-off">On &amp; off the pitch</Link>
          <Link prefetch={false} href="/big-games/clutch">Clutch performance</Link>
          <Link prefetch={false} href="/per90">Per 90</Link>
          <Link prefetch={false} href="/opponents">Opponents</Link>
          <Link prefetch={false} href="/honours">Honours</Link>
          <Link prefetch={false} href="/progression">Progression</Link>
          <Link href="/seasons" prefetch={false}>By season</Link>
          <Link href="/playmaking" prefetch={false}>Playmaking</Link>
          <Link href="/chance-creation" prefetch={false}>Chances by teammate</Link>
          <Link href="/passing" prefetch={false}>Passing</Link>
          <Link href="/speed" prefetch={false}>Speed &amp; distance</Link>
          <Link prefetch={false} href="/pitch-maps">Pitch maps</Link>
          <Link prefetch={false} href="/movement">Off the ball</Link>
          <Link prefetch={false} href="/availability">Availability</Link>
          <Link prefetch={false} href="/chemistry">Chemistry</Link>
          <Link prefetch={false} href="/teammates">Teammates</Link>
          <Link prefetch={false} href="/attacking-threat">Attacking threat</Link>
          <Link prefetch={false} href="/shooting/shot-map">Shot map</Link>
          <Link prefetch={false} href="/shooting/goalkeepers">Goalkeeper battles</Link>
          <Link prefetch={false} href="/chemistry/goal-combinations">Goal combinations</Link>
          <Link prefetch={false} href="/shooting/evolution">Shot evolution</Link>
          <Link prefetch={false} href="/passing/line-breaking">Line-breaking passes</Link>
          <Link prefetch={false} href="/finishing">Finishing</Link>
          <Link href="/defense" prefetch={false}>Defense</Link>
          <Link href="/calendar" prefetch={false}>Match calendar</Link>
          <Link href="/studio" prefetch={false}>Creator Studio</Link>
          <Link href="/stat-cards" prefetch={false}>Stat cards</Link>
          <Link href="/dribbles" prefetch={false}>Dribbles</Link>
          <Link href="/coverage" prefetch={false}>Data coverage</Link>
          <Link href="/shooting" prefetch={false}>Shooting</Link>
          <Link href="/shooting/xg-xa" prefetch={false}>xG &amp; xA</Link>
          <Link href="/fouls-drawn" prefetch={false}>Fouls drawn</Link>
          <Link href="/records#milestone-countdown" prefetch={false}>Next milestones</Link>
          <Link href="/yamal-vs-messi" prefetch={false}>Yamal vs Messi</Link>
          <Link href="/yamal-vs-ronaldo" prefetch={false}>Yamal vs Ronaldo</Link>
          <Link href="/yamal-vs-messi-vs-ronaldo" prefetch={false}>Yamal vs Messi vs Ronaldo</Link>
          <Link href="/top-right-lamine" prefetch={false}>Top Right Lamine</Link>
          <Link href="/insights" prefetch={false}>Insights</Link>
          <Link href="/competitions" prefetch={false}>Competitions</Link>
          <Link href="/finals" prefetch={false}>Finals</Link>
          <Link href="/knockouts" prefetch={false}>Knockouts</Link>
        </HomeFeatures>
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
    </main>
  );
}
