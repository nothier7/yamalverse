'use client';

import { ArrowUpRight, Award, ChevronDown, Goal, Shirt, Trophy, X } from 'lucide-react';
import Link from 'next/link';
import { useId, useState } from 'react';
import { competitionEs, teamEs, type Locale } from '../lib/locale';
import { matchHref } from '../lib/matchSummary';
import type { buildHonoursTimeline, HonourOccurrence } from './honoursTimeline';
import AwardSummary from './AwardSummary';
import { groupHonours, matchesFilter, type HonourFilter } from './honourGroups';
import CampaignDetails from './CampaignDetails';

const FILTERS: { value: HonourFilter; en: string; es: string }[] = [
  { value: 'all', en: 'All honours', es: 'Todos' },
  { value: 'team', en: 'Team trophies', es: 'Títulos' },
  { value: 'individual', en: 'Individual awards', es: 'Premios individuales' },
  { value: 'selection', en: 'Team selections', es: 'Equipos ideales' },
];
const SOURCE_NAMES = new Map([
  ['fcbarcelona.com', 'FC Barcelona'],
  ['fcbarcelona.cat', 'FC Barcelona'],
  ['afe-futbol.com', 'AFE'],
  ['globesoccer.com', 'Globe Soccer'],
  ['isfhs.com', 'IFFHS'],
  ['rfef.es', 'RFEF'],
  ['unidadeditorial.es', 'Unidad Editorial'],
  ['fifa.com', 'FIFA'],
  ['inside.fifa.com', 'FIFA'],
  ['fifpro.org', 'FIFPRO'],
  ['iffhs.com', 'IFFHS'],
  ['laliga.com', 'La Liga'],
  ['laureus.com', 'Laureus'],
  ['uefa.com', 'UEFA'],
]);
const LINK = 'inline-flex min-h-8 items-center gap-1 rounded-sm text-xs font-medium hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300';

function awardId(period: string) {
  return 'awards-' + period.replace('/', '-');
}

function TimelineEntry({ entry, es }: { entry: HonourOccurrence; es: boolean }) {
  const { honour, period, campaign } = entry;
  const [expanded, setExpanded] = useState(false);
  const panelId = useId();
  const action = expanded ? (es ? 'Ocultar campaña' : 'Hide campaign') : (es ? 'Ver campaña' : 'Explore campaign');
  const officialSource = SOURCE_NAMES.get(new URL(honour.sourceUrl).hostname.replace(/^www\./, '')) ?? (es ? 'Fuente oficial' : 'Official source');
  const team = honour.category === 'team' ? honour.team : null;
  const title = es ? (honour.category === 'individual' ? honour.titleEs : competitionEs(honour.title)) : honour.title;
  const kind = honour.category === 'individual' ? honour.kind : 'team';
  const Icon = kind === 'selection' ? Shirt : kind === 'goal' ? Goal : kind === 'player' ? Award : Trophy;
  const category = team ? (es ? teamEs(team) : team) : kind === 'selection' ? period : null;
  return (
    <li className={`grid gap-1 px-3 py-3.5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-x-4 sm:px-4 ${expanded ? 'bg-slate-800/50' : ''}`}>
      <div className="flex min-w-0 items-center gap-3">
        <span aria-hidden="true" className={`grid size-10 shrink-0 place-items-center rounded-full border ${
          kind === 'selection' ? 'border-indigo-200/20 bg-indigo-300/10 text-indigo-200'
          : kind === 'goal' ? 'border-teal-200/20 bg-teal-200/10 text-teal-200'
          : 'border-amber-200/20 bg-amber-200/10 text-amber-200'
        }`}>
          <Icon className="size-5" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold leading-tight text-white">{title}</p>
          <p className="mt-1 text-[13px] leading-snug text-slate-300">
            {honour.category === 'individual'
              ? <>{category && <span className="text-indigo-200">{category} · </span>}{honour.context[es ? 'es' : 'en']}</>
              : <>{category} · {period}</>}
            {campaign?.kind === 'cup' && campaign.final ? (
              <> · <Link href={es ? '/es/partidos/' + campaign.final.id : matchHref(campaign.final.id)}
                prefetch={false} className="rounded-sm text-indigo-200 hover:underline focus-visible:outline-2 focus-visible:outline-indigo-300"
                aria-label={`${es ? 'Ver final:' : 'View final for'} ${title} ${period}`}>
                {es ? 'Ver final' : 'View final'}
              </Link></>
            ) : null}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pl-[3.25rem] sm:justify-end sm:pl-0">
        {campaign ? (
          <button type="button" onClick={() => setExpanded(!expanded)} aria-expanded={expanded} aria-controls={panelId}
            className={`${LINK} min-h-11 cursor-pointer text-amber-100`} aria-label={`${action}: ${title} ${period}`}>
            {action} <ChevronDown aria-hidden="true" className={`size-4 transition-transform ${expanded ? 'rotate-180' : ''}`} />
          </button>
        ) : null}
        <a href={honour.sourceUrl} target="_blank" rel="noreferrer" className={`${LINK} text-slate-300`}
          aria-label={es ? `Fuente: ${officialSource}, ${title} ${period}` : `${officialSource} source for ${title} ${period}`}>
          {officialSource} <ArrowUpRight aria-hidden="true" className="size-3" />
        </a>
      </div>
      {campaign ? (
        <div id={panelId} hidden={!expanded} className="sm:col-span-2">
          {expanded ? <CampaignDetails es={es} campaign={campaign} /> : null}
        </div>
      ) : null}
    </li>
  );
}

export default function HonoursTimelineView({ timeline, locale = 'en' }: {
  timeline: ReturnType<typeof buildHonoursTimeline>; locale?: Locale;
}) {
  const es = locale === 'es';
  const [filter, setFilter] = useState<HonourFilter>('all');
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const visible = timeline.filter(item => selectedYear === null || item.year === selectedYear).map(({ year, entries }) => ({
    year, groups: groupHonours(entries.filter(({ honour }) => matchesFilter(honour, filter))),
  })).filter(({ groups }) => groups.length);
  const seasons = visible.flatMap(({ groups }) => groups.flatMap(({ period }) => period?.includes('/') ? [period] : []));

  return (
    <section aria-labelledby="honours-timeline">
      <AwardSummary timeline={timeline} es={es} year={selectedYear} selectYear={year => {
        setSelectedYear(year);
        setFilter('individual');
      }} />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="honours-timeline" className="scroll-mt-20 text-lg font-semibold tracking-tight text-white sm:text-xl">{es ? 'Palmarés por año' : 'Honours by year'}</h2>
          {selectedYear !== null && (
            <button type="button" onClick={() => setSelectedYear(null)} className="inline-flex min-h-10 cursor-pointer items-center gap-1 text-sm text-amber-100 hover:underline">
              {es ? 'Mostrar todos los años' : 'Show all years'} <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
        <div role="group" aria-label={es ? 'Tipo de galardón' : 'Honours category'} className="grid w-full grid-cols-2 gap-1 rounded-lg border sm:flex sm:w-auto sm:flex-wrap border-white/10 bg-slate-950/50 p-1">
          {FILTERS.map(item => (
            <button key={item.value} type="button" onClick={() => { setSelectedYear(null); setFilter(item.value); }} aria-pressed={filter === item.value}
              className="min-h-10 rounded-md px-2.5 text-xs font-medium text-slate-300 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-indigo-300 aria-pressed:bg-indigo-300/15 aria-pressed:text-indigo-100 sm:text-sm">
              {item[locale]}
            </button>
          ))}
        </div>
      </div>
      <p className="sr-only" role="status">
        {es ? 'Resultados' : 'Results'}: {visible.reduce((sum, item) => sum + item.groups.reduce((n, g) => n + g.entries.length, 0), 0)}
      </p>
      {seasons.length > 1 ? (
        <nav aria-label={es ? 'Premios individuales por temporada' : 'Individual awards by season'}
          className="mb-4 flex flex-wrap items-center gap-x-4 border-y border-white/10 py-1 text-sm">
          <span className="font-medium text-slate-200">{es ? 'Premios por temporada' : 'Season awards'}</span>
          {seasons.map(period => (
            <a key={period} href={`#${awardId(period)}`} className="inline-flex min-h-10 items-center text-indigo-200 hover:underline focus-visible:outline-2 focus-visible:outline-indigo-300">{period}</a>
          ))}
        </nav>
      ) : null}
      <div className="space-y-4">
        {visible.map(({ year, groups }) => (
          <section key={year} aria-labelledby={`honours-${year}`}
            className="grid gap-2 sm:grid-cols-[4.5rem_minmax(0,1fr)] sm:gap-4">
            <h3 id={`honours-${year}`} className="border-l-2 border-amber-300/60 pl-2 text-base font-semibold tabular-nums text-slate-200 sm:self-start sm:py-2 sm:text-lg">
              {year}
            </h3>
            <div className="min-w-0 space-y-3">
              {groups.map(group => (
                <div key={group.period ?? group.kind}>
                  {group.kind === 'selection' && (
                    <h4 className="mb-2 text-sm font-semibold text-indigo-200">{es ? 'Equipos ideales' : 'Team selections'} · {group.entries.length}</h4>
                  )}
                  {group.period ? (
                    <h4 id={awardId(group.period)} className="mb-2 scroll-mt-20 text-sm font-semibold text-indigo-200">
                      {es ? `Premios individuales de ${group.period}` : `${group.period} individual awards`} · {group.entries.length}
                    </h4>
                  ) : null}
                  <ul className="divide-y divide-white/10 overflow-hidden rounded-xl border border-white/10 bg-slate-950/50">
                    {group.entries.map(entry => (
                      <TimelineEntry key={`${entry.honour.category}:${entry.honour.title}:${entry.period}`} entry={entry} es={es} />
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}
