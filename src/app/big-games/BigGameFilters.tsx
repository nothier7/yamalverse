'use client';

import { track } from '../lib/engagement';

import Form from 'next/form';
import { useState } from 'react';
import type { SiteLanguage } from '../lib/siteLanguages';
import { teamName } from '../lib/footballNames';
import { roundText } from '../lib/bigGamesText';
import { bigGamesPath, ROUND_FILTERS, type BigGameView, type getBigGameSelection } from '../lib/bigGames';

const filterText = {
  en: {
    search: 'Find an opponent',
    filters: 'Big Games filters',
    views: 'Big Games views',
    all: 'Combined',
    knockout: 'Knockouts',
    ranked: 'Ranked',
    cutoff: 'Opponent rank cutoff',
    rankedCount: 'ranked matches',
    team: 'Team',
    teams: 'All teams',
    period: 'Period',
    time: 'All time',
    seasons: 'Barcelona seasons',
    years: 'Spain years',
    round: 'Knockout round',
    any: 'Any round',
    exact: 'Single round',
    onward: 'Round onward',
    apply: 'Apply',
    suffix: ' filters',
  },
  es: {
    search: 'Buscar rival',
    filters: 'Filtros de grandes partidos',
    views: 'Vista de grandes partidos',
    all: 'Combinada',
    knockout: 'Eliminatorias',
    ranked: 'Por ranking',
    cutoff: 'Puesto máximo del rival en el ranking',
    rankedCount: 'partidos contra rivales del ranking',
    team: 'Equipo',
    teams: 'Ambos equipos',
    period: 'Período',
    time: 'Toda la carrera',
    seasons: 'Temporadas con el Barcelona',
    years: 'Años con España',
    round: 'Ronda eliminatoria',
    any: 'Todas las rondas',
    exact: 'Solo una ronda',
    onward: 'A partir de una ronda',
    apply: 'Aplicar',
    suffix: ' filtros',
  },
  fr: {
    search: 'Chercher un adversaire',
    filters: 'Filtres des grands matchs',
    views: 'Affichage des grands matchs',
    all: 'Combiné',
    knockout: 'Élimination directe',
    ranked: 'Classement',
    cutoff: 'Rang limite de l’adversaire',
    rankedCount: 'matchs face aux équipes classées',
    team: 'Équipe',
    teams: 'Les deux équipes',
    period: 'Période',
    time: 'Toute la carrière',
    seasons: 'Saisons au Barça',
    years: 'Années avec l’Espagne',
    round: 'Tour à élimination directe',
    any: 'Tous les tours',
    exact: 'Un seul tour',
    onward: 'À partir d’un tour',
    apply: 'Appliquer',
    suffix: ' les filtres',
  },
  pt: {
    search: 'Buscar adversário',
    filters: 'Filtros dos grandes jogos',
    views: 'Visualização dos grandes jogos',
    all: 'Combinado',
    knockout: 'Mata-mata',
    ranked: 'Por ranking',
    cutoff: 'Posição limite do adversário no ranking',
    rankedCount: 'jogos contra adversários do ranking',
    team: 'Equipe',
    teams: 'Ambas as equipes',
    period: 'Período',
    time: 'Toda a carreira',
    seasons: 'Temporadas pelo Barcelona',
    years: 'Anos pela Espanha',
    round: 'Fase do mata-mata',
    any: 'Todas as fases',
    exact: 'Só uma fase',
    onward: 'A partir de uma fase',
    apply: 'Aplicar',
    suffix: ' filtros',
  },
  ca: {
    search: 'Cerca un rival',
    filters: 'Filtres de grans partits',
    views: 'Vista de grans partits',
    all: 'Combinada',
    knockout: 'Eliminatòries',
    ranked: 'Per rànquing',
    cutoff: 'Posició límit del rival al rànquing',
    rankedCount: 'partits contra rivals del rànquing',
    team: 'Equip',
    teams: 'Tots dos equips',
    period: 'Període',
    time: 'Tota la carrera',
    seasons: 'Temporades al Barça',
    years: 'Anys amb Espanya',
    round: 'Ronda eliminatòria',
    any: 'Totes les rondes',
    exact: 'Una sola ronda',
    onward: 'A partir d’una ronda',
    apply: 'Aplica',
    suffix: ' els filtres',
  },
};

const VIEWS: BigGameView[] = ['all', 'knockout', 'ranked'];
const ROUND_GROUPS = ['exact', 'onward'] as const;
const CONTROL = 'min-h-11 min-w-0 rounded-lg border border-white/15 bg-slate-950/60 px-2 text-sm text-slate-100 scheme-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300';
const CHOICE = 'flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-md text-xs font-medium text-slate-300 transition-colors peer-not-checked:hover:bg-white/10 peer-checked:bg-indigo-200 peer-checked:font-semibold peer-checked:text-slate-950 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-indigo-300 sm:text-sm';

type Props = Pick<ReturnType<typeof getBigGameSelection>, 'filters' | 'options' | 'rankedCounts'> & {
  locale: SiteLanguage; seasonParams: { season: string; against: string; sample: string } | null;
};

export default function BigGameFilters({ filters, options, rankedCounts, locale, seasonParams }: Props) {
  const text = filterText[locale];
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
    <Form action={bigGamesPath(locale)} prefetch={false} onSubmit={() => track('filter')} aria-label={text.filters} className="mb-5 grid gap-2">
      {seasonParams && team !== 'international' && !period.startsWith('year:') &&
        Object.entries(seasonParams).map(([name, value]) => <input type="hidden" key={name} name={name} value={value} />)}
      <div className="grid gap-2 md:grid-cols-2">
        <fieldset className="grid grid-cols-3 gap-1 rounded-lg bg-slate-950/60 p-1">
          <legend className="sr-only">{text.views}</legend>
          {VIEWS.map((value) => (
            <label key={value}>
              <input className="peer sr-only" type="radio" name="view" value={value} defaultChecked={view === value}
                onChange={(event) => event.currentTarget.form?.requestSubmit()} />
              <span className={CHOICE}>{text[value]}</span>
            </label>
          ))}
        </fieldset>
        {view === 'knockout' ? <input type="hidden" name="top" value={cutoff} /> : (
          <fieldset className="grid grid-cols-3 gap-1 rounded-lg bg-slate-950/60 p-1">
            <legend className="sr-only">{text.cutoff}</legend>
            {rankedCounts.map(({ top, count }) => (
              <label key={top}>
                <input className="peer sr-only" type="radio" name="top" value={top} defaultChecked={cutoff === top}
                  onChange={(event) => event.currentTarget.form?.requestSubmit()} />
                <span className={CHOICE}>
                  Top {top}
                  <span className="tabular-nums opacity-80">({count}<span className="sr-only"> {text.rankedCount}</span>)</span>
                </span>
              </label>
            ))}
          </fieldset>
        )}
      </div>
      <div className="grid grid-cols-6 gap-2 lg:grid-cols-[1fr_9rem_9rem_13rem_auto]">
        <input type="search" aria-label={text.search} placeholder={text.search} defaultValue={query}
          name="q" maxLength={80} className={`${CONTROL} col-span-6 px-3 text-base placeholder:text-slate-400 lg:col-span-1`} />
        <select name="team" aria-label={text.team} value={team} onChange={(event) => changeTeam(event.target.value)}
          className={`${CONTROL} col-span-3 lg:col-span-1`}>
          <option value="">{text.teams}</option><option value="club">{teamName('Barcelona', locale)}</option><option value="international">{teamName('Spain', locale)}</option>
        </select>
        <select name="period" aria-label={text.period} value={period} onChange={(event) => setPeriod(event.target.value)}
          className={`${CONTROL} col-span-3 lg:col-span-1`}>
          <option value="">{text.time}</option>
          {team !== 'international' && options.seasons.length > 0 && (
            <optgroup label={text.seasons}>
              {options.seasons.map((season) => <option key={season} value={`season:${season}`}>{season}</option>)}
            </optgroup>
          )}
          {team !== 'club' && options.years.length > 0 && (
            <optgroup label={text.years}>
              {options.years.map((year) => <option key={year} value={`year:${year}`}>{year}</option>)}
            </optgroup>
          )}
        </select>
        <select name="round" aria-label={text.round} defaultValue={round?.value ?? ''}
          className={`${CONTROL} col-span-4 lg:col-span-1`}>
          <option value="">{text.any}</option>
          {ROUND_GROUPS.map((group) => (
            <optgroup key={group} label={text[group]}>
              {ROUND_FILTERS.filter((option) => option.group === group).map((option) => (
                <option key={option.value} value={option.value}>{roundText[locale][option.value]}</option>
              ))}
            </optgroup>
          ))}
        </select>
        <button type="submit" className={`${CONTROL} col-span-2 cursor-pointer border-indigo-300/25 bg-indigo-300/10 font-medium hover:bg-indigo-300/20 lg:col-span-1`}>
          {text.apply}<span className="max-sm:sr-only">{text.suffix}</span>
        </button>
      </div>
    </Form>
  );
}
