'use client';

import { useState } from 'react';
import { CompetitionComparison, CompetitionTable, type CompetitionColumn } from '../components/CompetitionComparison';
import type { StatsFilter } from '../components/StatsFilterBar';
import { competitionLabel } from '../lib/progression';
import type { getMotmStats } from '../lib/queries/getMotmStats';
import { fallbackStatsPeriods } from '../lib/statsPeriods';
import type { MotmCompetitionStats } from '../types/stats';

function formatShare(share: number) {
  return `${share.toFixed(1)}%`;
}

const COLUMNS: readonly CompetitionColumn<MotmCompetitionStats>[] = [
  { label: 'Matches', value: (row) => String(row.totalGames) },
  { label: 'Awards', value: (row) => String(row.motmCount) },
  { label: 'Award rate', value: (row) => formatShare(row.motmPercent), highlight: true },
];

function AwardSummary({ stats }: { stats: MotmCompetitionStats }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-slate-700 bg-[#181f42] px-3 py-4 sm:px-5 sm:py-5">
      <div>
        <p className="text-sm font-medium text-white">All competitions</p>
        <p className="mt-1 text-xs text-slate-300 sm:text-sm">{stats.motmCount} {stats.motmCount === 1 ? 'award' : 'awards'} in {stats.totalGames} {stats.totalGames === 1 ? 'match' : 'matches'}</p>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-2xl font-semibold text-indigo-200 tabular-nums sm:text-3xl">{formatShare(stats.motmPercent)}</p>
        <p className="text-xs text-slate-300">Award rate</p>
      </div>
    </div>
  );
}

export default function MotmPageClient({ stats }: {
  stats: Awaited<ReturnType<typeof getMotmStats>>;
}) {
  const [selectedFilter, setSelectedFilter] = useState<StatsFilter | null>(null);
  const current = !selectedFilter ? stats?.all : selectedFilter.type === 'season'
    ? stats?.seasons[selectedFilter.value] : stats?.years[selectedFilter.value];
  const [summary, ...competitions] = current ?? [];

  return (
    <CompetitionComparison
      title="Lamine Yamal man of the match awards"
      description="See how often Yamal wins man of the match in each competition."
      filter={selectedFilter}
      periods={stats?.periods ?? fallbackStatsPeriods}
      onFilterChange={setSelectedFilter}
      summary={summary?.totalGames ? <AwardSummary stats={summary} /> : null}
    >
      {!stats ? (
        <p className="px-5 py-6 text-sm text-red-200" role="alert">Couldn’t load award stats. Try refreshing the page.</p>
      ) : !summary?.totalGames ? (
        <p className="px-5 py-6 text-sm text-slate-300">No matches have award data for this period.</p>
      ) : (
        <>
          <CompetitionTable caption="Man of the match awards by competition" rows={competitions} columns={COLUMNS} displayCompetition={competitionLabel} />
          <p className="border-t border-slate-700 px-3 py-3 text-xs text-slate-300 sm:px-5">
            Matches without award data are excluded. Award source: WhoScored.
          </p>
        </>
      )}
    </CompetitionComparison>
  );
}
