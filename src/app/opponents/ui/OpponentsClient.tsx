'use client';

import { ChevronRight, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { getTeamInitials } from '../../components/teamCrests';
import {
  buildOpponentRecords, getOpponentPeriods, rankOpponents,
  type OpponentMatch, type OpponentPeriod, type OpponentRecord, type OpponentScope, type OpponentSort,
} from '../../lib/opponents';
import OpponentHistory from './OpponentHistory';

const SCOPES: { value: OpponentScope; label: string }[] = [
  { value: 'all', label: 'All teams' },
  { value: 'Club', label: 'Clubs' },
  { value: 'International', label: 'National teams' },
];
const GRID = 'grid grid-cols-[minmax(0,1fr)_2.35rem_1.75rem_1.75rem_2.55rem_0.75rem] items-center gap-1 px-3 sm:grid-cols-[minmax(0,1fr)_3rem_2rem_2rem_3.5rem_1rem] sm:gap-2 sm:px-4';
const FOCUS = 'focus-visible:outline-2 focus-visible:outline-indigo-300';
const CONTROL = 'min-h-10 rounded-lg border border-white/10 bg-slate-950/60 px-3 text-sm text-slate-200 scheme-dark hover:border-white/25';

function ContributionBar({ record, max }: { record: OpponentRecord; max: number }) {
  return (
    <span aria-hidden="true" className="flex h-1 w-full max-w-32 overflow-hidden rounded-full bg-white/10">
      <span className="h-full shrink-0 bg-teal-300" style={{ width: `${record.goals / max * 100}%` }} />
      <span className="h-full shrink-0 bg-blue-300" style={{ width: `${record.assists / max * 100}%` }} />
    </span>
  );
}

function Legend() {
  return (
    <div className="flex gap-3 text-xs text-slate-300">
      <span className="flex items-center gap-1.5"><span aria-hidden="true" className="size-2 rounded-sm bg-teal-300" /> Goals</span>
      <span className="flex items-center gap-1.5"><span aria-hidden="true" className="size-2 rounded-sm bg-blue-300" /> Assists</span>
    </div>
  );
}

export default function OpponentsClient({ matches }: { matches: OpponentMatch[] }) {
  const [scope, setScope] = useState<OpponentScope>('all');
  const [period, setPeriod] = useState<OpponentPeriod>('all');
  const [sort, setSort] = useState<OpponentSort>('contributions');
  const [query, setQuery] = useState('');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const options = useMemo(() => getOpponentPeriods(matches, scope), [matches, scope]);
  const records = useMemo(() => buildOpponentRecords(matches, scope, period), [matches, scope, period]);
  const ranked = rankOpponents(records, query, sort);
  const selected = ranked.find(({ key }) => key === selectedKey);
  const desktopRecord = selected ?? ranked[0];
  const max = records.reduce((largest, record) => Math.max(largest, record.contributions), 1);
  const periods: { value: OpponentPeriod; label: string }[] = [
    { value: 'all', label: 'All time' },
    ...options.seasons.map((season): { value: OpponentPeriod; label: string } => (
      { value: `season:${season}`, label: `${season} · Club` }
    )),
    ...options.years.map((year): { value: OpponentPeriod; label: string } => (
      { value: `year:${year}`, label: `${year} · International` }
    )),
  ];

  function changeScope(next: OpponentScope) {
    const available = getOpponentPeriods(matches, next);
    const valid = period === 'all' || available.seasons.some((season) => period === `season:${season}`)
      || available.years.some((year) => period === `year:${year}`);
    setScope(next);
    if (!valid) setPeriod('all');
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2 sm:gap-3">
        <div className="relative w-full sm:max-w-64">
          <Search aria-hidden="true" className="pointer-events-none absolute start-3 top-3 size-4 text-slate-400" />
          <input type="search" aria-label="Search opponents" placeholder="Search opponents"
            value={query} onChange={(event) => setQuery(event.target.value)}
            className={`${CONTROL} ${FOCUS} w-full ps-9 pe-10 [&::-webkit-search-cancel-button]:hidden`} />
          {query ? (
            <button type="button" aria-label="Clear search" onClick={() => setQuery('')}
              className={`${FOCUS} absolute inset-y-0 end-0 grid w-10 place-items-center rounded-e-lg text-slate-300 hover:text-white`}>
              <X aria-hidden="true" className="size-4" />
            </button>
          ) : null}
        </div>
        <div role="group" aria-label="Opponent type" className="flex flex-wrap items-center gap-1 rounded-lg border border-white/10 bg-slate-950/60 p-1">
          {SCOPES.map(({ value, label }) => (
            <button key={value} type="button" aria-pressed={scope === value} onClick={() => changeScope(value)}
              className={`${FOCUS} min-h-8 rounded-md px-2.5 text-xs font-medium text-slate-300 hover:bg-white/10 aria-pressed:bg-indigo-300/15 aria-pressed:text-indigo-100 sm:px-3 sm:text-sm`}>
              {label}
            </button>
          ))}
        </div>
        <select aria-label="Period" value={period} className={`${CONTROL} ${FOCUS}`}
          onChange={(event) => setPeriod(periods.find(({ value }) => value === event.target.value)?.value ?? 'all')}>
          {periods.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section aria-labelledby="opponents-ranking" className="min-w-0 overflow-hidden rounded-xl border border-white/10 bg-slate-950/50">
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-3 sm:px-4">
            <div>
              <h2 id="opponents-ranking" className="text-base font-semibold text-white">Opponent rankings</h2>
              <p role="status" className="text-xs text-slate-400">{ranked.length} {ranked.length === 1 ? 'opponent' : 'opponents'}</p>
            </div>
            <select aria-label="Sort by" value={sort} className={`${CONTROL} ${FOCUS} min-h-9`}
              onChange={(event) => setSort(event.target.value === 'appearances' ? 'appearances' : 'contributions')}>
              <option value="contributions">Most G+A</option>
              <option value="appearances">Most played</option>
            </select>
          </div>
          {ranked.length ? (
            <>
              <div aria-hidden="true" className={`${GRID} border-y border-white/10 bg-white/[0.035] py-2 text-center text-[11px] font-medium text-slate-400`}>
                <span className="text-left">Opponent</span><span>Apps</span><span>G</span><span>A</span><span>G+A</span>
              </div>
              <ol aria-label="Ranked opponents" className="divide-y divide-white/10">
                {ranked.map((record, index) => {
                  const expanded = record.key === selected?.key;
                  const active = record.key === desktopRecord?.key;
                  return (
                    <li key={record.key}>
                      <button type="button" aria-expanded={expanded} aria-controls={expanded ? 'opponents-mobile-history opponents-desktop-history' : undefined}
                        onClick={() => setSelectedKey(expanded ? null : record.key)}
                        className={`${GRID} ${FOCUS} min-h-16 w-full cursor-pointer py-2 text-center text-sm tabular-nums outline-offset-[-2px] transition-colors hover:bg-white/[0.06] ${expanded ? 'bg-indigo-300/10' : active ? 'lg:bg-indigo-300/10' : ''}`}>
                        <span className="flex min-w-0 items-center gap-2 text-left sm:gap-2.5">
                          <span aria-hidden="true" className="w-5 shrink-0 text-right text-xs text-slate-400">{index + 1}</span>
                          <span aria-hidden="true" className="hidden size-8 shrink-0 place-items-center rounded-md bg-indigo-300/10 text-[10px] font-semibold text-indigo-200 sm:grid">
                            {getTeamInitials(record.name)}
                          </span>
                          <span className="grid min-w-0 gap-1.5">
                            <span className="font-semibold leading-tight text-slate-100">{record.name}</span>
                            <ContributionBar record={record} max={max} />
                          </span>
                        </span>
                        <span className="text-slate-300">{record.matches.length}<span className="sr-only"> appearances</span></span>
                        <span className="text-slate-300">{record.goals}<span className="sr-only"> goals</span></span>
                        <span className="text-slate-300">{record.assists}<span className="sr-only"> assists</span></span>
                        <span className="font-semibold text-indigo-100">
                          {record.contributions}{record.complete ? '' : '*'}<span className="sr-only"> recorded goals plus assists</span>
                        </span>
                        <ChevronRight aria-hidden="true" className={`size-3.5 text-slate-400 ${expanded ? 'rotate-90 lg:rotate-0' : ''}`} />
                      </button>
                      {expanded ? (
                        <div className="border-t border-white/10 bg-slate-900/70 lg:hidden">
                          <OpponentHistory record={record} id="opponents-mobile-history" />
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ol>
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-white/10 px-3 py-3 sm:px-4">
                <Legend />
                {ranked.some(({ complete }) => !complete) ? (
                  <p className="text-xs text-slate-400">* Some match stats were not recorded.</p>
                ) : null}
              </div>
            </>
          ) : (
            <div className="border-t border-white/10 px-4 py-8 text-sm text-slate-300">
              <p>{matches.length ? 'No opponents match these filters.' : 'No matches have been logged yet.'}</p>
              {query || scope !== 'all' || period !== 'all' ? (
                <button type="button" className={`${FOCUS} mt-2 min-h-8 rounded text-indigo-200 underline underline-offset-4`}
                  onClick={() => { setQuery(''); setScope('all'); setPeriod('all'); setSelectedKey(null); }}>
                  Clear filters
                </button>
              ) : null}
            </div>
          )}
        </section>
        {desktopRecord ? (
          <div className="sticky top-24 hidden max-h-[calc(100dvh-7rem)] overflow-y-auto rounded-xl border border-white/10 bg-slate-950/55 lg:block">
            <OpponentHistory record={desktopRecord} id="opponents-desktop-history" />
          </div>
        ) : null}
      </div>
    </>
  );
}
