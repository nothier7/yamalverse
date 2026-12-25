'use client';

import { track } from '../lib/engagement';

import Form from 'next/form';
import { useState } from 'react';
import { ROUND_FILTERS, type BigGameView, type getBigGameSelection } from '../lib/bigGames';

const VIEWS: { value: BigGameView; label: string }[] = [
  { value: 'all', label: 'Combined' },
  { value: 'knockout', label: 'Knockouts' },
  { value: 'ranked', label: 'Ranked' },
];
const ROUND_GROUPS = [
  { value: 'exact', label: 'Single round' },
  { value: 'onward', label: 'Round onward' },
];
const CONTROL = 'min-h-11 min-w-0 rounded-lg border border-white/15 bg-slate-950/60 px-2 text-sm text-slate-100 scheme-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300';
const CHOICE = 'flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-md text-xs font-medium text-slate-300 transition-colors peer-not-checked:hover:bg-white/10 peer-checked:bg-indigo-200 peer-checked:font-semibold peer-checked:text-slate-950 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-indigo-300 sm:text-sm';

type Props = Pick<ReturnType<typeof getBigGameSelection>, 'filters' | 'options' | 'rankedCounts'>;

export default function BigGameFilters({ filters, options, rankedCounts }: Props) {
  const { scope, active, view, cutoff, round, query } = filters;
  const [team, setTeam] = useState(scope === 'all' ? '' : scope.toLowerCase());
  const [period, setPeriod] = useState(active.kind === 'all' ? '' : `${active.kind}:${active.value}`);

  function changeTeam(next: string) {
    setTeam(next);
    if ((next === 'international' && period.startsWith('season:')) || (next === 'club' && period.startsWith('year:'))) {
      setPeriod('');
    }
  }

  return (
    <Form action="/big-games" prefetch={false} onSubmit={() => track('filter')} aria-label="Big Games filters" className="mb-5 grid gap-2">
      <div className="grid gap-2 md:grid-cols-2">
        <fieldset className="grid grid-cols-3 gap-1 rounded-lg bg-slate-950/60 p-1">
          <legend className="sr-only">Big Games views</legend>
          {VIEWS.map(({ value, label }) => (
            <label key={value}>
              <input className="peer sr-only" type="radio" name="view" value={value} defaultChecked={view === value}
                onChange={(event) => event.currentTarget.form?.requestSubmit()} />
              <span className={CHOICE}>{label}</span>
            </label>
          ))}
        </fieldset>
        {view === 'knockout' ? <input type="hidden" name="top" value={cutoff} /> : (
          <fieldset className="grid grid-cols-3 gap-1 rounded-lg bg-slate-950/60 p-1">
            <legend className="sr-only">Opponent rank cutoff</legend>
            {rankedCounts.map(({ top, count }) => (
              <label key={top}>
                <input className="peer sr-only" type="radio" name="top" value={top} defaultChecked={cutoff === top}
                  onChange={(event) => event.currentTarget.form?.requestSubmit()} />
                <span className={CHOICE}>
                  Top {top}
                  <span className="tabular-nums opacity-80">({count}<span className="sr-only"> ranked matches</span>)</span>
                </span>
              </label>
            ))}
          </fieldset>
        )}
      </div>
      <div className="grid grid-cols-6 gap-2 lg:grid-cols-[1fr_8rem_8rem_13rem_auto]">
        <input type="search" aria-label="Find an opponent" placeholder="Find an opponent" defaultValue={query}
          name="q" maxLength={80} className={`${CONTROL} col-span-6 px-3 text-base placeholder:text-slate-400 lg:col-span-1`} />
        <select name="team" aria-label="Team" value={team} onChange={(event) => changeTeam(event.target.value)}
          className={`${CONTROL} col-span-3 lg:col-span-1`}>
          <option value="">All teams</option><option value="club">Barcelona</option><option value="international">Spain</option>
        </select>
        <select name="period" aria-label="Period" value={period} onChange={(event) => setPeriod(event.target.value)}
          className={`${CONTROL} col-span-3 lg:col-span-1`}>
          <option value="">All time</option>
          {team !== 'international' && options.seasons.length > 0 && (
            <optgroup label="Barcelona seasons">
              {options.seasons.map((season) => <option key={season} value={`season:${season}`}>{season}</option>)}
            </optgroup>
          )}
          {team !== 'club' && options.years.length > 0 && (
            <optgroup label="Spain years">
              {options.years.map((year) => <option key={year} value={`year:${year}`}>{year}</option>)}
            </optgroup>
          )}
        </select>
        <select name="round" aria-label="Knockout round" defaultValue={round?.value ?? ''}
          className={`${CONTROL} col-span-4 lg:col-span-1`}>
          <option value="">Any round</option>
          {ROUND_GROUPS.map((group) => (
            <optgroup key={group.value} label={group.label}>
              {ROUND_FILTERS.filter((option) => option.group === group.value).map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </optgroup>
          ))}
        </select>
        <button type="submit" className={`${CONTROL} col-span-2 cursor-pointer border-indigo-300/25 bg-indigo-300/10 font-medium hover:bg-indigo-300/20 lg:col-span-1`}>
          Apply<span className="max-sm:sr-only"> filters</span>
        </button>
      </div>
    </Form>
  );
}
