'use client';

import { CalendarDays, ChevronDown } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getStatsPeriods } from '../lib/queries/getStatsPeriods';
import { fallbackStatsPeriods } from '../lib/statsPeriods';

export type StatsFilter = { type: 'season'; value: string } | { type: 'year'; value: number };

type StatsFilterBarProps = {
  selectedFilter: StatsFilter | null;
  onChange: (filter: StatsFilter | null) => void;
  emptyLabel?: string;
};

export default function StatsFilterBar({
  selectedFilter,
  onChange,
  emptyLabel = 'All time',
}: StatsFilterBarProps) {
  const [periods, setPeriods] = useState(fallbackStatsPeriods);

  useEffect(() => {
    let active = true;
    void getStatsPeriods().then((nextPeriods) => {
      if (active && nextPeriods) setPeriods(nextPeriods);
    });
    return () => { active = false; };
  }, []);

  return (
    <label className="grid w-full max-w-sm gap-1.5 sm:w-60 sm:shrink-0">
      <span className="text-xs font-medium text-slate-300">Period</span>
      <span className="relative block">
        <CalendarDays aria-hidden="true" className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-indigo-200" />
        <select
          value={selectedFilter ? `${selectedFilter.type}:${selectedFilter.value}` : ''}
          onChange={({ target }) => {
            if (!target.value) { onChange(null); return; }
            const [type, value] = target.value.split(':');
            if (type === 'season' && periods.seasons.includes(value)) onChange({ type, value });
            if (type === 'year' && periods.years.includes(Number(value))) onChange({ type, value: Number(value) });
          }}
          className="min-h-11 w-full cursor-pointer appearance-none rounded-lg border border-slate-600 bg-[#111635] pe-9 ps-9 text-base font-medium text-white scheme-dark transition-colors hover:border-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300 sm:text-sm"
        >
          <option value="">{emptyLabel}</option>
          <optgroup label="Seasons">
            {[...periods.seasons].reverse().map((season) => (
              <option key={season} value={`season:${season}`}>{season} season</option>
            ))}
          </optgroup>
          <optgroup label="Calendar years">
            {[...periods.years].reverse().map((year) => (
              <option key={year} value={`year:${year}`}>{year}</option>
            ))}
          </optgroup>
        </select>
        <ChevronDown aria-hidden="true" className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-slate-300" />
      </span>
    </label>
  );
}
