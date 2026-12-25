'use client';

import { track } from '../lib/engagement';

import Form from 'next/form';
import { useState } from 'react';
import type { Locale } from '../lib/locale';
import { bigGamesPath, ROUND_FILTERS, type BigGameView, type getBigGameSelection } from '../lib/bigGames';

const VIEWS: { value: BigGameView; label: string; labelEs: string }[] = [
  { value: 'all', label: 'Combined', labelEs: 'Combinada' },
  { value: 'knockout', label: 'Knockouts', labelEs: 'Eliminatorias' },
  { value: 'ranked', label: 'Ranked', labelEs: 'Por ranking' },
];
const ROUND_GROUPS = [
  { value: 'exact', label: 'Single round', labelEs: 'Solo una ronda' },
  { value: 'onward', label: 'Round onward', labelEs: 'A partir de una ronda' },
];
const CONTROL = 'min-h-11 min-w-0 rounded-lg border border-white/15 bg-slate-950/60 px-2 text-sm text-slate-100 scheme-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300';
const CHOICE = 'flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-md text-xs font-medium text-slate-300 transition-colors peer-not-checked:hover:bg-white/10 peer-checked:bg-indigo-200 peer-checked:font-semibold peer-checked:text-slate-950 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-indigo-300 sm:text-sm';

type Props = Pick<ReturnType<typeof getBigGameSelection>, 'filters' | 'options' | 'rankedCounts'> & { locale: Locale };

export default function BigGameFilters({ filters, options, rankedCounts, locale }: Props) {
  const es = locale === 'es';
  const searchLabel = es ? 'Buscar rival' : 'Find an opponent';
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
    <Form action={bigGamesPath(locale)} prefetch={false} onSubmit={() => track('filter')} aria-label={es ? 'Filtros de grandes partidos' : 'Big Games filters'} className="mb-5 grid gap-2">
      <div className="grid gap-2 md:grid-cols-2">
        <fieldset className="grid grid-cols-3 gap-1 rounded-lg bg-slate-950/60 p-1">
          <legend className="sr-only">{es ? 'Vista de grandes partidos' : 'Big Games views'}</legend>
          {VIEWS.map(({ value, label, labelEs }) => (
            <label key={value}>
              <input className="peer sr-only" type="radio" name="view" value={value} defaultChecked={view === value}
                onChange={(event) => event.currentTarget.form?.requestSubmit()} />
              <span className={CHOICE}>{es ? labelEs : label}</span>
            </label>
          ))}
        </fieldset>
        {view === 'knockout' ? <input type="hidden" name="top" value={cutoff} /> : (
          <fieldset className="grid grid-cols-3 gap-1 rounded-lg bg-slate-950/60 p-1">
            <legend className="sr-only">{es ? 'Puesto máximo del rival en el ranking' : 'Opponent rank cutoff'}</legend>
            {rankedCounts.map(({ top, count }) => (
              <label key={top}>
                <input className="peer sr-only" type="radio" name="top" value={top} defaultChecked={cutoff === top}
                  onChange={(event) => event.currentTarget.form?.requestSubmit()} />
                <span className={CHOICE}>
                  Top {top}
                  <span className="tabular-nums opacity-80">({count}<span className="sr-only">{es ? ' partidos contra rivales del ranking' : ' ranked matches'}</span>)</span>
                </span>
              </label>
            ))}
          </fieldset>
        )}
      </div>
      <div className="grid grid-cols-6 gap-2 lg:grid-cols-[1fr_9rem_9rem_13rem_auto]">
        <input type="search" aria-label={searchLabel} placeholder={searchLabel} defaultValue={query}
          name="q" maxLength={80} className={`${CONTROL} col-span-6 px-3 text-base placeholder:text-slate-400 lg:col-span-1`} />
        <select name="team" aria-label={es ? 'Equipo' : 'Team'} value={team} onChange={(event) => changeTeam(event.target.value)}
          className={`${CONTROL} col-span-3 lg:col-span-1`}>
          <option value="">{es ? 'Ambos equipos' : 'All teams'}</option><option value="club">Barcelona</option><option value="international">{es ? 'España' : 'Spain'}</option>
        </select>
        <select name="period" aria-label={es ? 'Período' : 'Period'} value={period} onChange={(event) => setPeriod(event.target.value)}
          className={`${CONTROL} col-span-3 lg:col-span-1`}>
          <option value="">{es ? 'Toda la carrera' : 'All time'}</option>
          {team !== 'international' && options.seasons.length > 0 && (
            <optgroup label={es ? 'Temporadas con el Barcelona' : 'Barcelona seasons'}>
              {options.seasons.map((season) => <option key={season} value={`season:${season}`}>{season}</option>)}
            </optgroup>
          )}
          {team !== 'club' && options.years.length > 0 && (
            <optgroup label={es ? 'Años con España' : 'Spain years'}>
              {options.years.map((year) => <option key={year} value={`year:${year}`}>{year}</option>)}
            </optgroup>
          )}
        </select>
        <select name="round" aria-label={es ? 'Ronda eliminatoria' : 'Knockout round'} defaultValue={round?.value ?? ''}
          className={`${CONTROL} col-span-4 lg:col-span-1`}>
          <option value="">{es ? 'Todas las rondas' : 'Any round'}</option>
          {ROUND_GROUPS.map((group) => (
            <optgroup key={group.value} label={es ? group.labelEs : group.label}>
              {ROUND_FILTERS.filter((option) => option.group === group.value).map((option) => (
                <option key={option.value} value={option.value}>{es ? option.labelEs : option.label}</option>
              ))}
            </optgroup>
          ))}
        </select>
        <button type="submit" className={`${CONTROL} col-span-2 cursor-pointer border-indigo-300/25 bg-indigo-300/10 font-medium hover:bg-indigo-300/20 lg:col-span-1`}>
          {es ? 'Aplicar' : 'Apply'}<span className="max-sm:sr-only">{es ? ' filtros' : ' filters'}</span>
        </button>
      </div>
    </Form>
  );
}
