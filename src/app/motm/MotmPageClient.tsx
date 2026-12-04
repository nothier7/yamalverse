'use client';

import { useEffect, useState } from 'react';
import StatsFilterBar, { type StatsFilter } from '../components/StatsFilterBar';
import StatBox from '../components/ui/StatBox';
import { getMotmStats } from '../lib/queries/getMotmStats';
import { MotmCompetitionStats } from '../types/stats';

// Hoist static constants outside component (rendering-hoist-jsx)
const noteText = '! We use WhoScored MOTM data as a standard source.';

const COMPETITION_TITLES: Record<string, string> = {
  'La Liga': 'La Liga',
  'Copa del Rey': 'Copa del Rey',
  'Champions Lg': 'Champions League',
  'Supercopa de Espana': 'Spanish Super Cup',
  'UEFA Euro Qualifying': 'EURO Qualifiers',
  'UEFA Euro': 'EURO',
  'Friendlies (M)': 'Friendlies',
  'UEFA Nations League': 'Nations League',
  'World Cup': 'World Cup',
};

function MotmStatsCard({ title, stats }: { title: string; stats: MotmCompetitionStats }) {
  return (
    <div className="w-full max-w-md rounded-2xl border border-white/10 bg-gradient-to-br from-slate-900/60 via-slate-900/40 to-slate-950/65 px-8 py-6 shadow-[0_18px_40px_-30px_rgba(0,0,0,0.9)] backdrop-blur">
      <h3 className="text-xl font-semibold text-white">{title}</h3>
      <div className="grid grid-cols-2 gap-4 mt-4">
        <StatBox label="MOTM Awards" value={stats.motmCount} />
        <StatBox label="MOTM Share" value={`${stats.motmPercent.toFixed(1)}%`} />
      </div>
    </div>
  );
}

export default function MotmPageClient() {
  const [selectedFilter, setSelectedFilter] = useState<StatsFilter | null>(null);

  const [result, setResult] = useState<{
    filter: StatsFilter | null;
    stats: MotmCompetitionStats[] | null;
  } | null>(null);

  useEffect(() => {
    let active = true;
    const filterParams =
      selectedFilter?.type === 'season'
        ? { season: selectedFilter.value }
        : selectedFilter?.type === 'year'
        ? { year: selectedFilter.value }
        : {};

    getMotmStats(filterParams)
      .then((stats) => {
        if (active) setResult({ filter: selectedFilter, stats });
      })
      .catch((err) => {
        if (!active) return;
        console.error('Error fetching MOTM stats:', err);
        setResult({ filter: selectedFilter, stats: null });
      });
    return () => { active = false; };
  }, [selectedFilter]);

  const title = selectedFilter
    ? `${selectedFilter.value} ${selectedFilter.type === 'season' ? 'Season' : 'Year'} MOTM Awards`
    : 'All-Time MOTM Awards';
  const current = result?.filter === selectedFilter ? result : null;

  return (
    <div className="relative z-10 flex flex-col items-center gap-6 px-4 py-10 text-white">
      <div className="text-center space-y-2">
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="text-xs text-slate-300">{noteText}</p>
      </div>

      <StatsFilterBar
        selectedFilter={selectedFilter}
        onChange={setSelectedFilter}
      />

      {!current ? (
        <div className="text-slate-300" role="status">Loading MOTM stats…</div>
      ) : !current.stats ? (
        <div className="bg-red-500/10 border border-red-400/40 p-4 rounded-lg text-red-100" role="alert">
          Couldn’t load MOTM stats. Try changing the period.
        </div>
      ) : current.stats.length === 0 ? (
        <p className="text-sm text-slate-300">No matches are logged for this period.</p>
      ) : (
        <div className="flex flex-wrap justify-center gap-4">
          {current.stats.map((stat) => (
            <MotmStatsCard
              key={stat.competition}
              title={
                stat.competition === 'All Competitions'
                  ? stat.competition
                  : COMPETITION_TITLES[stat.competition] || stat.competition
              }
              stats={stat}
            />
          ))}
        </div>
      )}
    </div>
  );
}
