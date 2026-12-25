'use client';

import { Search, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useOptimistic, useRef, useState, useTransition } from 'react';
import { archiveHref, archiveParams, matchScope, readArchiveFilters, type ArchiveView } from '../lib/matchArchive';
import { competitionLabel } from '../lib/progression';
import { track } from '../lib/engagement';
import { competitionEs, type Locale } from '../lib/locale';

const TEAMS = [
  { value: '', en: 'All teams', es: 'Todos' },
  { value: 'club', en: 'Barcelona', es: 'Barcelona' },
  { value: 'international', en: 'Spain', es: 'España' },
];
const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300';
const CONTROL = `min-h-11 min-w-0 rounded-lg border border-white/10 bg-slate-950/60 px-3 text-sm text-slate-100 scheme-dark ${FOCUS}`;

type Props = { initialFilters: ArchiveView['filters']; optionsByScope: ArchiveView['options']; locale: Locale };

export default function ArchiveControls({ initialFilters, optionsByScope, locale }: Props) {
  const es = locale === 'es';
  const searchLabel = es ? 'Buscar rival' : 'Search opponents';
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [filters, setFilters] = useOptimistic(initialFilters);
  const [draft, setDraft] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const { scope, period, competition } = filters;
  const options = optionsByScope[scope];
  const search = draft ?? filters.search;
  const periodKey = period.kind === 'all' ? '' : `${period.kind}:${period.value}`;
  const filtered = scope !== 'all' || Boolean(search || periodKey || competition);

  useEffect(() => {
    function cancelSearch() {
      clearTimeout(timer.current);
      setDraft(null);
    }
    window.addEventListener('popstate', cancelSearch);
    return () => {
      window.removeEventListener('popstate', cancelSearch);
      clearTimeout(timer.current);
    };
  }, []);

  function updateFilters(changes: Record<string, string>) {
    track('filter');
    clearTimeout(timer.current);
    const params = archiveParams({ ...filters, search, page: 1 });
    for (const [name, value] of Object.entries(changes)) {
      if (value) params.set(name, value);
      else params.delete(name);
    }
    const next = readArchiveFilters(params, optionsByScope[matchScope(params.get('team'))]);
    startTransition(() => {
      setDraft(null);
      setFilters(next);
      router.replace(archiveHref(next, locale), { scroll: false });
    });
  }

  function editSearch(q: string) {
    clearTimeout(timer.current);
    setDraft(q);
    timer.current = setTimeout(() => updateFilters({ q }), 200);
  }

  return (
    <div aria-busy={pending} className="mb-5 grid gap-2 rounded-xl border border-white/10 bg-slate-950/50 p-3 sm:p-4">
      <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
        <div className="relative w-full min-w-0 sm:flex-1">
          <Search aria-hidden="true" className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input type="search" aria-label={searchLabel} placeholder={searchLabel}
            value={search} maxLength={80} onChange={(event) => editSearch(event.target.value)}
            className={`${CONTROL} w-full appearance-none ps-9 pe-11 placeholder:text-slate-400 [&::-webkit-search-cancel-button]:hidden`} />
          {search ? (
            <button type="button" aria-label={es ? 'Borrar búsqueda' : 'Clear opponent search'} onClick={() => updateFilters({ q: '' })}
              className={`absolute inset-y-0 end-0 grid w-11 place-items-center rounded-e-lg text-slate-300 hover:text-white ${FOCUS}`}>
              <X aria-hidden="true" className="size-4" />
            </button>
          ) : null}
        </div>
        <div role="group" aria-label={es ? 'Equipo' : 'Team'} className="flex flex-wrap gap-1 rounded-lg border border-white/10 bg-slate-950/60 p-1">
          {TEAMS.map(({ value, ...label }) => (
            <button key={value} type="button" aria-pressed={scope === matchScope(value)}
              onClick={() => updateFilters({ team: value })}
              className={`min-h-9 rounded-md px-2.5 text-xs font-medium text-slate-300 hover:bg-white/10 aria-pressed:bg-indigo-300/15 aria-pressed:text-indigo-100 sm:text-sm ${FOCUS}`}>
              {label[locale]}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-2 sm:flex sm:flex-wrap">
        <select aria-label={es ? 'Competición' : 'Competition'} value={competition} className={CONTROL}
          onChange={(event) => updateFilters({ competition: event.target.value })}>
          <option value="">{es ? 'Competiciones' : 'All competitions'}</option>
          {options.competitions.map((value) => <option key={value} value={value}>{es ? competitionEs(value) : competitionLabel(value)}</option>)}
        </select>
        <select aria-label={es ? 'Periodo' : 'Period'} value={periodKey} className={CONTROL}
          onChange={(event) => {
            const [key, value = ''] = event.target.value.split(':');
            updateFilters({ season: key === 'season' ? value : '', year: key === 'year' ? value : '' });
          }}>
          <option value="">{es ? 'Histórico' : 'All time'}</option>
          {options.seasons.length ? (
            <optgroup label={es ? 'Temporadas' : 'Seasons'}>
              {options.seasons.map((season) => <option key={season} value={`season:${season}`}>{season}</option>)}
            </optgroup>
          ) : null}
          {options.years.length ? (
            <optgroup label={es ? 'Años naturales' : 'Calendar years'}>
              {options.years.map((year) => <option key={year} value={`year:${year}`}>{year}</option>)}
            </optgroup>
          ) : null}
        </select>
        {filtered ? (
          <button type="button" className={`justify-self-start rounded-md px-2 py-2 text-sm text-indigo-200 hover:underline ${FOCUS}`}
            onClick={() => updateFilters({ team: '', q: '', competition: '', season: '', year: '' })}>
            {es ? 'Quitar filtros' : 'Reset filters'}
          </button>
        ) : null}
      </div>
    </div>
  );
}
