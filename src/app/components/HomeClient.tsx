'use client';

import { ArrowRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import AIInsightCard from './AIInsightCard';
import AllTimeCareerSection from '../components/AllTimeCareerSection';
import RecentFormSection, { LatestMatch } from './RecentFormSection';
import StatsFilterBar, { type StatsFilter } from './StatsFilterBar';
import StatBox from './ui/StatBox';
import { HomeInsightViewModel } from '../lib/ai-insights/getLatestHomeInsight';
import { YamalStats } from '../types/stats';
import { getAllTimeTeamStats, TeamCareerStats } from '../lib/queries/getAllTimeTeamStats';
import { getAllTimeStats } from '../lib/queries/getStats';
import { getRecentMatches, RecentMatchRow } from '../lib/queries/getRecentMatches';

const SNAPSHOT_METRICS = [
  ['Appearances', 'appearances'],
  ['Goals', 'goals'],
  ['Assists', 'assists'],
  ['G + A', 'contributions'],
  ['Min / Goal', 'minutesPerGoal'],
  ['Min / Contribution', 'minutesPerContribution'],
] as const satisfies ReadonlyArray<readonly [string, keyof YamalStats]>;

type HomeClientProps = {
  initialRecentMatches?: RecentMatchRow[] | null;
  initialCareerStats?: {
    barcelona: TeamCareerStats | null;
    spain: TeamCareerStats | null;
  } | null;
  initialHomeInsight?: HomeInsightViewModel | null;
};

type Snapshot = { filter: StatsFilter } & (
  | { kind: 'ready'; stats: YamalStats }
  | { kind: 'empty' }
  | { kind: 'error' }
);

export default function HomeClient({
  initialRecentMatches,
  initialCareerStats,
  initialHomeInsight,
}: HomeClientProps) {
  const [selectedFilter, setSelectedFilter] = useState<StatsFilter | null>(null);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [recentMatches, setRecentMatches] = useState<RecentMatchRow[]>(initialRecentMatches ?? []);
  const [recentLoading, setRecentLoading] = useState(initialRecentMatches == null);
  const [recentError, setRecentError] = useState<string | null>(null);
  const [careerStats, setCareerStats] = useState<{
    barcelona: TeamCareerStats | null;
    spain: TeamCareerStats | null;
  }>(initialCareerStats ?? { barcelona: null, spain: null });
  const [careerLoading, setCareerLoading] = useState(initialCareerStats == null);
  const [careerError, setCareerError] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedFilter) return;
    let active = true;
    const filter = selectedFilter;

    getAllTimeStats(filter.type === 'season' ? { season: filter.value } : { year: filter.value })
      .then((stats) => {
        if (!active) return;
        if (!stats) setSnapshot({ filter, kind: 'error' });
        else if (!stats.appearances) setSnapshot({ filter, kind: 'empty' });
        else setSnapshot({ filter, kind: 'ready', stats });
      })
      .catch((err) => {
        if (!active) return;
        console.error('Error fetching stats:', err);
        setSnapshot({ filter, kind: 'error' });
      });
    return () => { active = false; };
  }, [selectedFilter]);

  useEffect(() => {
    if (initialRecentMatches != null) return;
    let isActive = true;

    getRecentMatches(5)
      .then((data) => {
        if (!isActive) return;
        if (data === null) {
          setRecentError('Could not load the latest match.');
          return;
        }
        setRecentMatches(data);
      })
      .catch((err) => {
        console.error('Error fetching recent matches:', err);
        if (!isActive) return;
        setRecentError('Failed to load recent matches.');
      })
      .finally(() => {
        if (!isActive) return;
        setRecentLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [initialRecentMatches]);

  useEffect(() => {
    if (initialCareerStats != null) return;
    let isActive = true;

    Promise.all([
      getAllTimeTeamStats({ label: 'Barcelona', type: 'Club' }),
      getAllTimeTeamStats({ label: 'Spain', type: 'International' }),
    ])
      .then(([barcelona, spain]) => {
        if (!isActive) return;
        setCareerStats({ barcelona, spain });
      })
      .catch((err) => {
        console.error('Error fetching career stats:', err);
        if (!isActive) return;
        setCareerError('Failed to load career numbers.');
      })
      .finally(() => {
        if (!isActive) return;
        setCareerLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [initialCareerStats]);

  const snapshotTitle = selectedFilter
    ? `${selectedFilter.value} ${selectedFilter.type === 'season' ? 'Season' : 'Year'}`
    : 'Select a season or year';
  const currentSnapshot = snapshot?.filter === selectedFilter ? snapshot : null;

  return (
    <div className="relative z-10 flex flex-col gap-10 px-4 pt-6 pb-14 text-white sm:gap-14 sm:px-6 sm:pt-10 lg:px-12">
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
          <LatestMatch match={recentMatches[0]} loading={recentLoading} error={recentError} />
        </header>

        <Link
          href="/big-games"
          aria-labelledby="home-big-games-label"
          aria-describedby="home-big-games-description"
          className="group flex items-center justify-between gap-3 rounded-xl border border-slate-600 bg-[#111635] px-4 py-3.5 transition-colors hover:border-indigo-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300 sm:px-5"
        >
          <div>
            <h2 id="home-big-games-label" className="font-semibold text-white">Yamal vs. top teams</h2>
            <p id="home-big-games-description" className="mt-0.5 text-sm text-slate-300">
              Goals, assists, and ratings against ranked opponents and in knockout games.
            </p>
          </div>
          <ArrowRight aria-hidden="true" className="size-5 shrink-0 text-indigo-200 group-hover:text-white" />
        </Link>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
          <RecentFormSection matches={recentMatches.slice(1)} loading={recentLoading} error={recentError} />
          <AIInsightCard insight={initialHomeInsight ?? null} />
        </div>
      </div>

      <AllTimeCareerSection
        barcelona={careerStats.barcelona}
        spain={careerStats.spain}
        loading={careerLoading}
        error={careerError}
      />

      <section id="season-snapshot" className="mx-auto w-full max-w-6xl space-y-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="text-2xl font-semibold">Season snapshot</h2>
            <p className="mt-1 text-sm text-slate-300">See his appearances, goals, and assists by season or calendar year.</p>
          </div>
          <StatsFilterBar
            selectedFilter={selectedFilter}
            onChange={setSelectedFilter}
            emptyLabel="Choose a season or year"
          />
        </div>

        {selectedFilter ? (
          !currentSnapshot ? (
            <div className="rounded-2xl border border-white/10 bg-white/5 p-6 text-sm text-slate-300" role="status">
              Loading stats…
            </div>
          ) : currentSnapshot.kind === 'error' ? (
            <div className="rounded-2xl border border-red-400/40 bg-red-500/10 p-6 text-red-100" role="alert">
              Couldn’t load stats for this period. Try choosing it again.
            </div>
          ) : currentSnapshot.kind === 'ready' ? (
            <div className="rounded-2xl border border-white/10 bg-[#111635] p-4 sm:p-6">
              <h3 className="text-lg font-semibold text-white">{snapshotTitle} Overview</h3>
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-6">
                {SNAPSHOT_METRICS.map(([label, metric]) => (
                  <StatBox key={metric} label={label} value={
                    (metric === 'minutesPerGoal' || metric === 'minutesPerContribution') && currentSnapshot.stats[metric] === 0
                      ? '—'
                      : currentSnapshot.stats[metric]
                  } />
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-white/10 bg-white/5 p-6 text-slate-300">
              No matches are logged for this period.
            </div>
          )
        ) : (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6 text-sm text-slate-300">
            Choose a period to see its stats here.
          </div>
        )}
      </section>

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
                View radar →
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
    </div>
  );
}
