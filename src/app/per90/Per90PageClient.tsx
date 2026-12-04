'use client';

import { useEffect, useState } from 'react';
import { CompetitionComparison, CompetitionTable, type CompetitionColumn } from '../components/CompetitionComparison';
import type { StatsFilter } from '../components/StatsFilterBar';
import { getPer90Stats } from '../lib/queries/getPer90Stats';
import type { Per90Stats } from '../types/stats';

const COMPETITIONS = [
  { name: 'La Liga', label: 'La Liga' },
  { name: 'Champions Lg', label: 'Champions League' },
  { name: 'Copa del Rey', label: 'Copa del Rey' },
  { name: 'Supercopa de Espana', label: 'Spanish Super Cup' },
  { name: 'UEFA Euro', label: 'EURO' },
];

const rateFormat = new Intl.NumberFormat('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function formatRate(rate: number | null) {
  return rate == null ? '—' : rateFormat.format(rate);
}

const COLUMNS: readonly CompetitionColumn<Per90Stats>[] = [
  { label: 'Appearances', shortLabel: 'Apps', value: (row) => String(row.appearances) },
  { label: 'Goals', value: (row) => formatRate(row.goals_per90) },
  { label: 'Assists', value: (row) => formatRate(row.assists_per90) },
  { label: 'G + A', value: (row) => formatRate(row.ga_per90), highlight: true },
];

type StatsResult = Awaited<ReturnType<typeof getPer90Stats>>;

export default function Per90PageClient() {
  const [filter, setFilter] = useState<StatsFilter | null>(null);
  const [result, setResult] = useState<{ filter: StatsFilter | null; stats: StatsResult | null } | null>(null);

  useEffect(() => {
    let active = true;
    const period = filter?.type === 'season' ? { season: filter.value } : filter?.type === 'year' ? { year: filter.value } : {};

    getPer90Stats(period, COMPETITIONS)
      .then((stats) => {
        if (active) setResult({ filter, stats });
      })
      .catch((error) => {
        if (!active) return;
        console.error('Error fetching per-90 stats:', error);
        setResult({ filter, stats: null });
      });

    return () => { active = false; };
  }, [filter]);

  const current = result?.filter === filter ? result : null;

  return (
    <CompetitionComparison
      title="Lamine Yamal per 90 stats"
      description="Compare goals and assists per 90 minutes across competitions. Appearances show how many games went into each rate."
      filter={filter}
      onFilterChange={setFilter}
    >
      {!current ? (
        <p className="px-5 py-6 text-sm text-slate-300" role="status">Loading per-90 stats…</p>
      ) : !current.stats || current.stats.unavailable === COMPETITIONS.length ? (
        <p className="px-5 py-6 text-sm text-red-200" role="alert">Couldn’t load per-90 stats. Try refreshing the page.</p>
      ) : (
        <>
          {current.stats.rows.length > 0 ? (
            <CompetitionTable caption="Appearances and attacking output per 90 minutes by competition" rows={current.stats.rows} columns={COLUMNS} />
          ) : (
            <p className="px-5 py-6 text-sm text-slate-300">No per-90 stats are available for this period.</p>
          )}
          {current.stats.unavailable > 0 ? (
            <p className="border-t border-slate-700 px-5 py-3 text-xs text-slate-300" role="status">Some competitions couldn’t be loaded.</p>
          ) : null}
        </>
      )}
    </CompetitionComparison>
  );
}
