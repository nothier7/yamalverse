'use client';

import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useMemo } from 'react';
import { MatchRow } from '../components/RecentFormSection';
import { getArchiveOptions, getArchivePage, matchScope, readArchiveFilters } from '../lib/matchArchive';
import { competitionLabel } from '../lib/progression';
import type { MatchLogRow } from '../lib/queries/getMatchLog';

const TEAMS = [
  { value: '', label: 'All teams' },
  { value: 'club', label: 'Barcelona' },
  { value: 'international', label: 'Spain' },
];
const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300';
const CONTROL = `min-h-11 min-w-0 rounded-lg border border-white/10 bg-slate-950/60 px-3 text-sm text-slate-100 scheme-dark ${FOCUS}`;
const PAGE_LINK = `inline-flex min-h-10 items-center gap-1 rounded-md border border-white/10 px-2.5 text-xs font-medium text-slate-100 hover:bg-white/10 ${FOCUS}`;

function updateFilters(changes: Record<string, string>) {
  const url = new URL(window.location.href);
  url.searchParams.delete('page');
  for (const [name, value] of Object.entries(changes)) {
    if (value) url.searchParams.set(name, value);
    else url.searchParams.delete(name);
  }
  window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
}

function pageHref(params: URLSearchParams, page: number) {
  const next = new URLSearchParams(params);
  if (page === 1) next.delete('page');
  else next.set('page', String(page));
  return `/matches${next.size ? `?${next}` : ''}#match-results`;
}

export default function MatchArchive({ matches }: { matches: MatchLogRow[] }) {
  const params = useSearchParams();
  const scope = matchScope(params.get('team'));
  const options = useMemo(() => getArchiveOptions(matches, scope), [matches, scope]);
  const filters = readArchiveFilters(params, options);
  const { period, competition, search } = filters;
  const archive = getArchivePage(matches, filters);
  const periodKey = period.kind === 'all' ? '' : `${period.kind}:${period.value}`;
  const filtered = scope !== 'all' || Boolean(search || periodKey || competition);

  return (
    <>
      <div className="mb-5 grid gap-2 rounded-xl border border-white/10 bg-slate-950/50 p-3 sm:p-4">
        <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
          <div className="relative w-full min-w-0 sm:flex-1">
            <Search aria-hidden="true" className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input type="search" aria-label="Search opponents" placeholder="Search opponents"
              value={search} maxLength={80} onChange={(event) => updateFilters({ q: event.target.value })}
              className={`${CONTROL} w-full appearance-none ps-9 pe-11 placeholder:text-slate-400 [&::-webkit-search-cancel-button]:hidden`} />
            {search ? (
              <button type="button" aria-label="Clear opponent search" onClick={() => updateFilters({ q: '' })}
                className={`absolute inset-y-0 end-0 grid w-11 place-items-center rounded-e-lg text-slate-300 hover:text-white ${FOCUS}`}>
                <X aria-hidden="true" className="size-4" />
              </button>
            ) : null}
          </div>
          <div role="group" aria-label="Team" className="flex flex-wrap gap-1 rounded-lg border border-white/10 bg-slate-950/60 p-1">
            {TEAMS.map(({ value, label }) => (
              <button key={value} type="button" aria-pressed={scope === matchScope(value)}
                onClick={() => {
                  const next = getArchiveOptions(matches, matchScope(value));
                  updateFilters({
                    team: value,
                    competition: next.competitions.includes(competition) ? competition : '',
                    season: period.kind === 'season' && next.seasons.includes(period.value) ? period.value : '',
                    year: period.kind === 'year' && next.years.includes(period.value) ? String(period.value) : '',
                  });
                }}
                className={`min-h-9 rounded-md px-2.5 text-xs font-medium text-slate-300 hover:bg-white/10 aria-pressed:bg-indigo-300/15 aria-pressed:text-indigo-100 sm:text-sm ${FOCUS}`}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-2 sm:flex sm:flex-wrap">
          <select aria-label="Competition" value={competition} className={CONTROL}
            onChange={(event) => updateFilters({ competition: event.target.value })}>
            <option value="">All competitions</option>
            {options.competitions.map((value) => <option key={value} value={value}>{competitionLabel(value)}</option>)}
          </select>
          <select aria-label="Period" value={periodKey} className={CONTROL}
            onChange={(event) => {
              const [key, value = ''] = event.target.value.split(':');
              updateFilters({ season: key === 'season' ? value : '', year: key === 'year' ? value : '' });
            }}>
            <option value="">All time</option>
            {options.seasons.length ? (
              <optgroup label="Seasons">
                {options.seasons.map((season) => <option key={season} value={`season:${season}`}>{season}</option>)}
              </optgroup>
            ) : null}
            {options.years.length ? (
              <optgroup label="Calendar years">
                {options.years.map((year) => <option key={year} value={`year:${year}`}>{year}</option>)}
              </optgroup>
            ) : null}
          </select>
          {filtered ? (
            <button type="button" className={`justify-self-start rounded-md px-2 py-2 text-sm text-indigo-200 hover:underline ${FOCUS}`}
              onClick={() => updateFilters({ team: '', q: '', competition: '', season: '', year: '' })}>
              Reset filters
            </button>
          ) : null}
        </div>
      </div>

      <section id="match-results" aria-labelledby="match-results-title" className="scroll-mt-20 overflow-hidden rounded-xl border border-white/10 bg-slate-950/50">
        <div className="flex items-center justify-between gap-2 px-3 py-3 sm:px-4">
          <h2 id="match-results-title" className="font-semibold text-white">Match log</h2>
          <p role="status" className="text-xs tabular-nums text-slate-400">
            {archive.total} {archive.total === 1 ? 'match' : 'matches'}
          </p>
        </div>
        {!archive.total ? (
          <p className="border-t border-white/10 px-4 py-8 text-sm text-slate-300">
            {matches.length ? 'No matches found for these filters.' : 'No matches have been logged yet.'}
          </p>
        ) : archive.groups.map(({ label, matches: group }) => (
          <section key={label} aria-label={label}>
            <h3 className="border-y border-white/10 bg-white/[0.035] px-3 py-2 text-xs font-semibold text-slate-300 sm:px-4">{label}</h3>
            <ol className="divide-y divide-white/10">
              {group.map((match) => <MatchRow key={match.id} match={match} archive />)}
            </ol>
          </section>
        ))}
        {archive.pageCount > 1 ? (
          <nav aria-label="Match log pages" className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-3 py-3 sm:px-4">
            <p className="text-xs tabular-nums text-slate-400">Page {archive.page} of {archive.pageCount}</p>
            <div className="flex items-center gap-2">
              {archive.page > 1 ? (
                <Link href={pageHref(params, archive.page - 1)} prefetch={false} className={PAGE_LINK}>
                  <ChevronLeft aria-hidden="true" className="size-4" /> Previous
                </Link>
              ) : null}
              {archive.page < archive.pageCount ? (
                <Link href={pageHref(params, archive.page + 1)} prefetch={false} className={PAGE_LINK}>
                  Next <ChevronRight aria-hidden="true" className="size-4" />
                </Link>
              ) : null}
            </div>
          </nav>
        ) : null}
      </section>
    </>
  );
}
