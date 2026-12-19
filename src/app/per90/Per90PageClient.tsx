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
  const [byGame, setByGame] = useState(false);
  const [filter, setFilter] = useState<StatsFilter | null>(null);
  const rows = filter ? stats?.[filter.type][filter.value] : stats?.allTime;

  const overall = rows?.[0];
  const basis = byGame ? 'per game' : 'per 90 minutes';
  return (
    <CompetitionComparison
      title="Lamine Yamal goals & assists per game"
      description="Compare every appearance, including substitute appearances, with a full 90 minutes for Barcelona and Spain."
      summary={overall && (
        <section aria-label="Rate comparison" className="mb-5">
          <div className="grid grid-cols-2 divide-x divide-white/10 border-y border-white/15 py-4">
            {([['Goals per game', overall.perGame.goals], ['Goals per 90', overall.goals]] as const).map(([label, value]) => (
              <div key={label} className="ps-4 first:ps-0 sm:ps-7">
                <p className="text-sm text-slate-300">{label}</p>
                <p className="mt-1 text-3xl font-semibold tabular-nums text-white">{formatRate(value)}</p>
              </div>
            ))}
          </div>
          <p className="my-3 text-sm leading-6 text-slate-300">Across {overall.appearances} appearances, Yamal averages {formatRate(overall.perGame.assists)} assists per game and {formatRate(overall.assists)} per 90. A 15-minute cameo counts as one game but only one sixth of a 90.</p>
          <div role="group" aria-label="Competition rate" className="inline-flex gap-1 rounded-lg border border-white/10 bg-slate-950/50 p-1">
            {['Per 90 minutes', 'Per game'].map((label, index) => (
              <button type="button" key={label} aria-pressed={byGame === (index === 1)} onClick={() => setByGame(index === 1)}
                className="min-h-10 rounded-md px-4 text-sm font-medium text-slate-300 hover:text-white aria-pressed:bg-indigo-300/15 aria-pressed:text-white">{label}</button>
            ))}
          </div>
        </section>
      )}
      filter={filter}
      onFilterChange={setFilter}
      periods={stats?.periods ?? { seasons: [], years: [] }}
    >
      {stats === null ? (
        <p className="px-5 py-6 text-sm text-red-200" role="alert">Couldn’t load per-90 stats. Try refreshing the page.</p>
      ) : rows?.length ? (
        <CompetitionTable caption={`Appearances and attacking output ${basis} by competition`}
          rows={byGame ? rows.map(row => ({ ...row, ...row.perGame })) : rows} columns={COLUMNS} />
      ) : (
        <p className="px-5 py-6 text-sm text-slate-300">No per-90 stats are available for this period.</p>
      )}
    </CompetitionComparison>
  );
}
