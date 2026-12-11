'use client';

import { useState } from 'react';
import { CompetitionComparison, CompetitionTable, type CompetitionColumn } from '../components/CompetitionComparison';
import type { StatsFilter } from '../components/StatsFilterBar';
import type { Per90Summary } from '../lib/per90';

const rateFormat = new Intl.NumberFormat('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function formatRate(rate: number | null) {
  return rate === null ? '—' : rateFormat.format(rate);
}

const COLUMNS: readonly CompetitionColumn<Per90Summary['allTime'][number]>[] = [
  { label: 'Appearances', shortLabel: 'Apps', value: (row) => String(row.appearances) },
  { label: 'Goals', value: (row) => formatRate(row.goals) },
  { label: 'Assists', value: (row) => formatRate(row.assists) },
  { label: 'G + A', value: (row) => formatRate(row.contributions), highlight: true },
];

export default function Per90PageClient({ stats }: { stats: Per90Summary | null }) {
  const [filter, setFilter] = useState<StatsFilter | null>(null);
  const rows = filter ? stats?.[filter.type][filter.value] : stats?.allTime;

  return (
    <CompetitionComparison
      title="Lamine Yamal per 90 stats"
      description="Goals, assists and their combined total per 90 minutes played for Barcelona and Spain."
      filter={filter}
      onFilterChange={setFilter}
      periods={stats?.periods ?? { seasons: [], years: [] }}
    >
      {stats === null ? (
        <p className="px-5 py-6 text-sm text-red-200" role="alert">Couldn’t load per-90 stats. Try refreshing the page.</p>
      ) : rows?.length ? (
        <CompetitionTable caption="Appearances and attacking output per 90 minutes by competition" rows={rows} columns={COLUMNS} />
      ) : (
        <p className="px-5 py-6 text-sm text-slate-300">No per-90 stats are available for this period.</p>
      )}
    </CompetitionComparison>
  );
}
