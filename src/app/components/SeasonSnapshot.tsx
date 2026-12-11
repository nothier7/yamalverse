'use client';

import { useState } from 'react';
import type { SnapshotPeriod } from '../lib/seasonSnapshot';

type Team = keyof SnapshotPeriod['teams'];
type Snapshot = SnapshotPeriod['teams']['all'];
const SELECT = 'min-h-11 min-w-0 rounded-lg border border-slate-600 bg-[#111635] px-2 text-sm font-medium text-white scheme-dark transition-colors hover:border-indigo-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300';

function SnapshotNumbers({ snapshot }: { snapshot: Snapshot }) {
  const { totals, comparison } = snapshot;
  const metrics = [
    ['Apps', totals.appearances],
    ['Goals', totals.goals],
    ['Assists', totals.assists],
    ['G+A', totals.contributions],
    ['G+A/90', totals.per90?.toFixed(2)],
  ] as const;
  const delta = comparison && comparison.currentGA - comparison.previousGA;

  return (
    <>
      <dl className="grid grid-cols-5 divide-x divide-slate-700 border-y border-slate-700 py-4 text-center tabular-nums">
        {metrics.map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse gap-1">
            <dt className="text-xs text-slate-300 sm:text-sm">
              {label === 'Apps' ? <><span className="sm:hidden" aria-hidden="true">Apps</span><span className="sr-only sm:not-sr-only">Appearances</span></> : label}
            </dt>
            <dd className="text-xl font-semibold tracking-tight text-white sm:text-3xl">
              {value ?? <><span aria-hidden="true">–</span><span className="sr-only">Unavailable</span></>}
            </dd>
          </div>
        ))}
      </dl>
      {comparison && delta !== null && (
        <p className="mt-3 text-sm text-slate-300 tabular-nums">
          <strong className="font-semibold text-indigo-200">
            {delta > 0 ? '+' : ''}{delta} G+A
          </strong> vs {comparison.previousLabel} after {comparison.count} {comparison.count === 1 ? 'appearance' : 'appearances'}
          {' '}<span className="whitespace-nowrap text-white">({comparison.currentGA} vs {comparison.previousGA})</span>
        </p>
      )}
    </>
  );
}

export default function SeasonSnapshot({ periods }: { periods: SnapshotPeriod[] | null }) {
  const [label, setLabel] = useState('');
  const [team, setTeam] = useState<Team>('all');
  const period = periods?.find((option) => option.label === label) ?? periods?.[0];
  const snapshot = period?.teams[team];

  return (
    <section id="season-snapshot" aria-labelledby="snapshot-title" className="min-w-0">
      <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 id="snapshot-title" className="text-xl font-semibold tracking-tight">
          {period?.axis === 'year' ? 'Year snapshot' : 'Season snapshot'}
        </h2>
        {period && periods && (
          <div className="grid grid-cols-2 gap-2">
            <select aria-label="Period" className={SELECT} value={period.label} onChange={(event) => setLabel(event.target.value)}>
              <optgroup label="Seasons">
                {periods.filter(({ axis }) => axis === 'season').map(({ label }) => <option key={label}>{label}</option>)}
              </optgroup>
              <optgroup label="Calendar years">
                {periods.filter(({ axis }) => axis === 'year').map(({ label }) => <option key={label}>{label}</option>)}
              </optgroup>
            </select>
            <select aria-label="Team" className={SELECT} value={team} onChange={({ target: { value } }) => {
              if (value === 'all' || value === 'Club' || value === 'International') setTeam(value);
            }}>
              <option value="all">All teams</option>
              <option value="Club">Barcelona</option>
              <option value="International">Spain</option>
            </select>
          </div>
        )}
      </div>
      <div aria-live="polite" aria-atomic="true">
        {snapshot ? <SnapshotNumbers snapshot={snapshot} /> : (
          <p className="text-sm text-slate-300">
            {periods === null ? 'Match stats are unavailable. Try refreshing the page.' : 'No appearances logged for this selection.'}
          </p>
        )}
      </div>
    </section>
  );
}
