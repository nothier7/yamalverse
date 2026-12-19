'use client';

import { ArrowRight, ArrowUpRight, Award, Trophy } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { matchHref } from '../lib/matchSummary';
import { honours } from './honoursData';
import { buildHonoursTimeline, type HonourFilter, type HonourFinal, type HonourOccurrence } from './honoursTimeline';

const FILTERS: { value: HonourFilter; label: string }[] = [
  { value: 'all', label: 'All honours' },
  { value: 'team', label: 'Team trophies' },
  { value: 'individual', label: 'Individual awards' },
];
const SOURCE_NAMES = new Map([
  ['fcbarcelona.com', 'FC Barcelona'],
  ['fifa.com', 'FIFA'],
  ['inside.fifa.com', 'FIFA'],
  ['fifpro.org', 'FIFPRO'],
  ['iffhs.com', 'IFFHS'],
  ['laliga.com', 'La Liga'],
  ['laureus.com', 'Laureus'],
  ['uefa.com', 'UEFA'],
]);
const LINK = 'inline-flex min-h-8 items-center gap-1 rounded-sm text-xs font-medium hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300';

function TimelineEntry({ entry }: { entry: HonourOccurrence }) {
  const { honour, period, finalId } = entry;
  const officialSource = SOURCE_NAMES.get(new URL(honour.sourceUrl).hostname.replace(/^www\./, '')) ?? 'Official source';
  const team = honour.category === 'team' ? honour.team : null;
  return (
    <li className="grid gap-1 px-3 py-3.5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-4 sm:px-4">
      <div className="flex min-w-0 items-center gap-3">
        <span aria-hidden="true" className={`grid size-8 shrink-0 place-items-center rounded-lg ${team ? 'bg-amber-300/10 text-amber-200' : 'bg-indigo-300/10 text-indigo-200'}`}>
          {team ? <Trophy className="size-4" /> : <Award className="size-4" />}
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold leading-tight text-white">{honour.title}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-400">{team ?? 'Individual award'} · {period}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pl-11 sm:justify-end sm:pl-0">
        {finalId !== null ? (
          <Link href={matchHref(finalId)} prefetch={false} className={`${LINK} text-indigo-200`}
            aria-label={`View final for ${honour.title} ${period}`}>
            View final <ArrowRight aria-hidden="true" className="size-3" />
          </Link>
        ) : null}
        <a href={honour.sourceUrl} target="_blank" rel="noreferrer" className={`${LINK} text-slate-300`}
          aria-label={`${officialSource} source for ${honour.title} ${period}`}>
          {officialSource} <ArrowUpRight aria-hidden="true" className="size-3" />
        </a>
      </div>
    </li>
  );
}

export default function HonoursTimelineView({ finals }: { finals: HonourFinal[] }) {
  const [filter, setFilter] = useState<HonourFilter>('all');
  const timeline = buildHonoursTimeline(honours, finals, filter);

  return (
    <section aria-labelledby="honours-timeline">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="honours-timeline" className="text-lg font-semibold tracking-tight text-white sm:text-xl">Honours by year</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">Club seasons are grouped by the year they ended.</p>
        </div>
        <div role="group" aria-label="Honours category" className="flex flex-wrap gap-1 rounded-lg border border-white/10 bg-slate-950/50 p-1">
          {FILTERS.map(({ value, label }) => (
            <button key={value} type="button" onClick={() => setFilter(value)} aria-pressed={filter === value}
              className="min-h-10 rounded-md px-2.5 text-xs font-medium text-slate-300 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-indigo-300 aria-pressed:bg-indigo-300/15 aria-pressed:text-indigo-100 sm:text-sm">
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-4">
        {timeline.map(({ year, entries }) => (
          <section key={year} aria-labelledby={`honours-${year}`}
            className="grid gap-2 sm:grid-cols-[4.5rem_minmax(0,1fr)] sm:gap-4">
            <h3 id={`honours-${year}`} className="border-l-2 border-amber-300/60 pl-2 text-base font-semibold tabular-nums text-slate-200 sm:self-start sm:py-2 sm:text-lg">
              {year}
            </h3>
            <ul className="min-w-0 divide-y divide-white/10 overflow-hidden rounded-xl border border-white/10 bg-slate-950/50">
              {entries.map((entry) => (
                <TimelineEntry key={`${entry.honour.category}:${entry.honour.title}:${entry.period}`} entry={entry} />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  );
}
