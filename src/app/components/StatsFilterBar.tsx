'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import { getStatsPeriods } from '../lib/queries/getStatsPeriods';
import { fallbackStatsPeriods } from '../lib/statsPeriods';

type StatsFilterBarProps = {
  selectedFilter: { type: 'season' | 'year'; value: string | number } | null;
  onChange: (filter: { type: 'season' | 'year'; value: string | number } | null) => void;
};

export default function StatsFilterBar({
  selectedFilter,
  onChange,
}: StatsFilterBarProps) {
  const [periods, setPeriods] = useState(fallbackStatsPeriods);

  useEffect(() => {
    let active = true;
    void getStatsPeriods().then((nextPeriods) => {
      if (active && nextPeriods) setPeriods(nextPeriods);
    });
    return () => { active = false; };
  }, []);

  const optionStyle: CSSProperties = {
    backgroundColor: '#0b1040',
    color: '#ffffff',
  };

  return (
    <div className="flex items-center gap-4 flex-wrap text-white mb-6">
      <select
        aria-label="Select season"
        value={selectedFilter?.type === 'season' ? selectedFilter.value : ''}
        onChange={(e) => {
          const val = e.target.value;
          if (val) onChange({ type: 'season', value: val });
        }}
        className="bg-slate-950/80 text-white border border-white/15 p-2 rounded backdrop-blur focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent disabled:opacity-40"
        style={{ colorScheme: 'dark' }}
        disabled={selectedFilter?.type === 'year'}
      >
        <option value="">Select Season</option>
        {periods.seasons.map((season) => (
          <option key={season} value={season} style={optionStyle}>{season}</option>
        ))}
      </select>

      <select
        aria-label="Select year"
        value={selectedFilter?.type === 'year' ? selectedFilter.value : ''}
        onChange={(e) => {
          const val = e.target.value;
          if (val) onChange({ type: 'year', value: Number(val) });
        }}
        className="bg-slate-950/80 text-white border border-white/15 p-2 rounded backdrop-blur focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent disabled:opacity-40"
        style={{ colorScheme: 'dark' }}
        disabled={selectedFilter?.type === 'season'}
      >
        <option value="">Select Year</option>
        {periods.years.map((year) => (
          <option key={year} value={year} style={optionStyle}>{year}</option>
        ))}
      </select>

      {selectedFilter && (
        <button
          onClick={() => onChange(null)}
          className="text-sm text-red-400 underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
        >
          Clear Filter
        </button>
      )}
    </div>
  );
}
