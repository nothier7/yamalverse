'use client';

import { Check, ChevronDown, Link2, Search, SlidersHorizontal, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useOptimistic, useRef, useState, useTransition } from 'react';
import { archiveHref, archiveParams, matchScope, minimums, outcomes, rankOptions, readArchiveFilters } from '../lib/matchArchive';
import type { ArchiveView } from '../lib/matchArchiveResults';
import { teamName, competitionName } from '../lib/footballNames';
import { shareUrl, track } from '../lib/engagement';
import { gameOutcome } from '../localizedGames/matchText';
import { archiveText } from './archiveText';
import { languageTag, localizedPath, type SiteLanguage } from '../lib/siteLanguages';

const copy = {
  en: { search: 'Search opponents', clear: 'Clear opponent search', team: 'Team', all: 'All teams', competition: 'Competition',
    competitions: 'All competitions', period: 'Period', allTime: 'All time', seasons: 'Seasons', years: 'Calendar years', reset: 'Reset filters' },
  es: { search: 'Buscar rival', clear: 'Borrar búsqueda', team: 'Equipo', all: 'Todos', competition: 'Competición',
    competitions: 'Competiciones', period: 'Periodo', allTime: 'Histórico', seasons: 'Temporadas', years: 'Años naturales', reset: 'Quitar filtros' },
  fr: { search: 'Rechercher un adversaire', clear: 'Effacer la recherche', team: 'Équipe', all: 'Toutes', competition: 'Compétition',
    competitions: 'Toutes les compétitions', period: 'Période', allTime: 'Toute la carrière', seasons: 'Saisons', years: 'Années civiles', reset: 'Réinitialiser les filtres' },
  pt: { search: 'Buscar adversário', clear: 'Limpar busca', team: 'Equipe', all: 'Todas', competition: 'Competição',
    competitions: 'Todas as competições', period: 'Período', allTime: 'Toda a carreira', seasons: 'Temporadas', years: 'Anos', reset: 'Limpar filtros' },
  ca: { search: 'Cerca un rival', clear: 'Esborra la cerca', team: 'Equip', all: 'Tots', competition: 'Competició',
    competitions: 'Totes les competicions', period: 'Període', allTime: 'Tota la carrera', seasons: 'Temporades', years: 'Anys naturals', reset: 'Treu els filtres' },
};
const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300';
const CONTROL = `min-h-11 min-w-0 rounded-lg border border-white/10 bg-slate-950/60 px-3 text-sm text-slate-100 scheme-dark ${FOCUS}`;

function PerformanceFilters({ values, locale, update }: {
  values: ArchiveView['filters']['advanced']; locale: SiteLanguage; update: (changes: Record<string, string>) => void;
}) {
  const text = archiveText[locale];
  const number = new Intl.NumberFormat(languageTag[locale]);
  const fields = ['result', 'top', 'rating', 'minutes', 'goals', 'assists', 'dribbles'] as const;
  function options(key: typeof fields[number]) {
    if (key === 'result') return outcomes.map(code =>
      <option key={code} value={code}>{gameOutcome(code, locale)?.label}</option>);
    if (key === 'top') return rankOptions.map(rank => <option key={rank} value={rank}>Top {rank}</option>);
    const value = values[key];
    const levels = minimums[key];
    const choices = value && !levels.includes(value) ? [...levels, value].sort((a, b) => a - b) : levels;
    return choices.map(min => <option key={min} value={min}>{number.format(min)}+</option>);
  }
  return (
    <div className="border-t border-white/10 pt-3">
      <div className="grid grid-cols-2 items-end gap-2 sm:grid-cols-4 lg:grid-cols-7">
        {fields.map(key => (
          <label key={key} className="grid min-w-0 gap-1.5 text-xs font-medium text-slate-300">
            {text[key]}
            <select className={CONTROL + (values[key] ? ' border-indigo-300/60 text-white' : '')}
              value={values[key] ?? ''} onChange={event => update({ [key]: event.target.value })}>
              <option value="">{text.any}</option>
              {options(key)}
            </select>
          </label>
        ))}
      </div>
      {values.top && <p className="mt-2 text-xs leading-5 text-slate-300">{text.ranks}</p>}
    </div>
  );
}

function CopyResults({ url, disabled, locale }: { url: string; disabled: boolean; locale: SiteLanguage }) {
  const text = archiveText[locale];
  const [state, setState] = useState<'idle' | 'copied' | 'manual'>('idle');
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      track('copy_link');
      setState('copied');
    } catch {
      setState('manual');
    }
  }
  return <>
    <button type="button" disabled={disabled} onClick={copy}
      className={`ms-auto inline-flex min-h-11 items-center gap-1.5 rounded-md px-1.5 text-sm font-medium text-indigo-200 hover:text-white disabled:opacity-50 ${FOCUS}`}>
      {state === 'copied' ? <Check aria-hidden size={16} /> : <Link2 aria-hidden size={16} />}
      <span aria-live="polite">{state === 'copied' ? text.copied : text.copy}</span>
    </button>
    {state === 'manual' && <input aria-label={text.copy} className={CONTROL + ' w-full'} readOnly
      value={url} onFocus={e => e.currentTarget.select()} />}
  </>;
}

type Props = { initialFilters: ArchiveView['filters']; optionsByScope: ArchiveView['options']; locale: SiteLanguage };

export default function ArchiveControls({ initialFilters, optionsByScope, locale }: Props) {
  const t = copy[locale];
  const teams = [['', t.all], ['club', teamName('Barcelona', locale)], ['international', teamName('Spain', locale)]];
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [filters, setFilters] = useOptimistic(initialFilters);
  const [draft, setDraft] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const { scope, period, competition } = filters;
  const options = optionsByScope[scope];
  const search = draft ?? filters.search;
  const periodKey = period.kind === 'all' ? '' : `${period.kind}:${period.value}`;
  const active = Object.values(filters.advanced).filter(v => v !== null).length;
  const [expanded, setExpanded] = useState(active > 0);
  const filtered = scope !== 'all' || Boolean(search || periodKey || competition || active);
  const url = shareUrl(localizedPath('/matches', locale) ?? '/matches', archiveParams(initialFilters));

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

  function updateFilters(changes: Record<string, string> | 'reset') {
    track('filter');
    clearTimeout(timer.current);
    const params = changes === 'reset' ? new URLSearchParams() : archiveParams({ ...filters, search, page: 1 });
    for (const [name, value] of Object.entries(changes === 'reset' ? {} : changes)) {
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
          <input type="search" aria-label={t.search} placeholder={t.search}
            value={search} maxLength={80} onChange={(event) => editSearch(event.target.value)}
            className={`${CONTROL} w-full appearance-none ps-9 pe-11 placeholder:text-slate-400 [&::-webkit-search-cancel-button]:hidden`} />
          {search ? (
            <button type="button" aria-label={t.clear} onClick={() => updateFilters({ q: '' })}
              className={`absolute inset-y-0 end-0 grid w-11 place-items-center rounded-e-lg text-slate-300 hover:text-white ${FOCUS}`}>
              <X aria-hidden="true" className="size-4" />
            </button>
          ) : null}
        </div>
        <div role="group" aria-label={t.team} className="flex flex-wrap gap-1 rounded-lg border border-white/10 bg-slate-950/60 p-1">
          {teams.map(([value, label]) => (
            <button key={value} type="button" aria-pressed={scope === matchScope(value)}
              onClick={() => updateFilters({ team: value })}
              className={`min-h-9 rounded-md px-2.5 text-xs font-medium text-slate-300 hover:bg-white/10 aria-pressed:bg-indigo-300/15 aria-pressed:text-indigo-100 sm:text-sm ${FOCUS}`}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-2 sm:flex sm:flex-wrap">
        <select aria-label={t.competition} value={competition} className={CONTROL}
          onChange={(event) => updateFilters({ competition: event.target.value })}>
          <option value="">{t.competitions}</option>
          {options.competitions.map(value => <option key={value} value={value}>{competitionName(value, locale)}</option>)}
        </select>
        <select aria-label={t.period} value={periodKey} className={CONTROL}
          onChange={(event) => {
            const [key, value = ''] = event.target.value.split(':');
            updateFilters({ season: key === 'season' ? value : '', year: key === 'year' ? value : '' });
          }}>
          <option value="">{t.allTime}</option>
          {options.seasons.length ? (
            <optgroup label={t.seasons}>
              {options.seasons.map((season) => <option key={season} value={`season:${season}`}>{season}</option>)}
            </optgroup>
          ) : null}
          {options.years.length ? (
            <optgroup label={t.years}>
              {options.years.map((year) => <option key={year} value={`year:${year}`}>{year}</option>)}
            </optgroup>
          ) : null}
        </select>
      </div>
      <div className="flex flex-wrap items-center gap-x-3">
        <button type="button" aria-expanded={expanded} aria-controls="archive-advanced" onClick={() => setExpanded(!expanded)}
          className={`inline-flex min-h-11 items-center gap-1.5 rounded-md text-sm font-medium text-white hover:text-indigo-200 ${FOCUS}`}>
          <SlidersHorizontal aria-hidden size={16} />
          {archiveText[locale].filters}{active ? ' (' + active + ')' : ''}
          <ChevronDown aria-hidden size={16} className={`motion-safe:transition-transform ${expanded ? 'rotate-180' : ''}`} />
        </button>
        <CopyResults key={url} url={url} disabled={pending || draft !== null} locale={locale} />
      </div>
      <div id="archive-advanced" hidden={!expanded}>
        <PerformanceFilters values={filters.advanced} update={updateFilters} locale={locale} />
      </div>
      {filtered ? (
        <button type="button" className={`min-h-10 justify-self-start rounded-md px-1 text-sm text-indigo-200 hover:underline ${FOCUS}`}
          onClick={() => updateFilters('reset')}>
          {t.reset}
        </button>
      ) : null}
    </div>
  );
}
