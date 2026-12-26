'use client';

import { ArrowRight, ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useMemo } from 'react';
import { competitionLabel } from '../../lib/progression';
import {
  compareTeamPeriods, getTeamPeriods, summarizeCompetitions, summarizeTeamMatches, teamMatchesHref,
  type TeamStatsMatch, type TeamStatsScope,
} from '../../lib/teamStats';
import TeamStatsComparison, { statNumber } from './TeamStatsComparison';

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300';
const SEGMENT = `min-h-10 rounded-md px-2.5 text-sm font-medium text-slate-300 hover:bg-white/10 aria-pressed:bg-indigo-300/15 aria-pressed:text-indigo-100 sm:px-3 ${FOCUS}`;
const SELECT = `min-h-11 min-w-0 rounded-lg border border-white/10 bg-[#121d33] px-2 text-sm text-slate-100 scheme-dark ${FOCUS}`;
const OVERVIEW_STATS = [
  ['appearances', 'Apps'],
  ['minutes', 'Minutes'],
  ['goals', 'Goals'],
  ['assists', 'Assists'],
  ['contributions', 'G+A'],
  ['per90', 'G+A per 90'],
] as const;
const COLUMNS = [
  ['appearances', 'Apps', 'Appearances'],
  ['goals', 'G', 'Goals'],
  ['assists', 'A', 'Assists'],
  ['contributions', 'G+A', 'Goals and assists'],
] as const;

function setStatsParams(values: Record<string, string | null>) {
  const url = new URL(window.location.href);
  if (!('metric' in values || 'through' in values)) url.searchParams.delete('through');
  for (const [name, value] of Object.entries(values)) {
    if (value === null) url.searchParams.delete(name);
    else url.searchParams.set(name, value);
  }
  window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
}

function Overview({ matches, scope, period }: { matches: TeamStatsMatch[]; scope: TeamStatsScope; period: string | null }) {
  const totals = summarizeTeamMatches(matches);
  const competitions = summarizeCompetitions(matches);

  return (
    <>
      <section aria-labelledby="team-totals-title" className="overflow-hidden rounded-xl border border-white/10 bg-slate-950/50">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 border-b border-white/10 px-3 py-3 sm:px-4">
          <h2 id="team-totals-title" className="font-semibold text-white">{period ?? 'All-time'} totals</h2>
          <Link href={teamMatchesHref(scope, period)} className={`inline-flex items-center gap-1 rounded-sm py-1 text-xs font-medium text-indigo-200 hover:underline ${FOCUS}`}>
            View matches <ArrowRight aria-hidden="true" className="size-3.5" />
          </Link>
        </div>
        <dl className="grid grid-cols-3 divide-x divide-white/10 text-center sm:grid-cols-6">
          {OVERVIEW_STATS.map(([key, label], index) => (
            <div key={key} className={`px-1 py-2.5 sm:py-4 ${index >= 3 ? 'border-t border-white/10 sm:border-t-0' : ''}`}>
              <dt className="text-xs text-slate-400">{label}</dt>
              <dd className={`mt-0.5 text-xl font-semibold tabular-nums sm:text-2xl ${key === 'contributions' ? 'text-teal-200' : 'text-white'}`}>
                {statNumber(totals[key])}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="team-competitions-title" className="mt-4 overflow-hidden rounded-xl border border-white/10 bg-slate-950/50">
        <div className="px-3 py-3 sm:px-4">
          <h2 id="team-competitions-title" className="font-semibold text-white">By competition</h2>
          <p className="mt-0.5 text-xs text-slate-400">Select a competition to see the matches behind the totals.</p>
        </div>
        {competitions.length ? (
          <table className="w-full table-fixed border-collapse text-xs tabular-nums sm:text-sm">
            <thead className="border-y border-white/10 bg-white/[0.035] text-slate-400">
              <tr>
                <th scope="col" className="px-3 py-2 text-left font-medium sm:px-4">Competition</th>
                {COLUMNS.map(([key, short, label]) => (
                  <th key={key} scope="col" className="w-10 px-1 py-2 text-center font-medium sm:w-[4.5rem]">
                    <span aria-hidden="true">{short}</span><span className="sr-only">{label}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {competitions.map((row) => (
                <tr key={row.competition ?? 'unspecified'} className="hover:bg-white/[0.025]">
                  <th scope="row" className="px-3 py-2.5 text-left font-medium text-slate-100 sm:px-4">
                    {row.competition ? (
                      <Link href={teamMatchesHref(scope, period, row.competition)} prefetch={false}
                        className={`inline-flex min-h-8 items-center gap-1.5 rounded-sm hover:text-indigo-100 hover:underline ${FOCUS}`}>
                        {competitionLabel(row.competition)}
                        <ArrowUpRight aria-hidden="true" className="size-3 shrink-0 text-indigo-300" />
                      </Link>
                    ) : 'Unspecified competition'}
                  </th>
                  {COLUMNS.map(([key]) => (
                    <td key={key} className={`px-1 py-2.5 text-center ${key === 'contributions' ? 'font-semibold text-teal-200' : 'text-slate-200'}`}>
                      {statNumber(row[key])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p className="border-t border-white/10 px-4 py-5 text-sm text-slate-300">No recorded matches in this period.</p>}
      </section>
    </>
  );
}

export default function TeamStatsExplorer({ matches, scope }: { matches: TeamStatsMatch[]; scope: TeamStatsScope }) {
  const params = useSearchParams();
  const periods = useMemo(() => getTeamPeriods(matches, scope), [matches, scope]);
  const [latest] = periods;
  const field = scope === 'Club' ? 'season' : 'year';
  const rawPeriod = params.get(field);
  const compare = params.get('view') === 'compare' && periods.length > 1;
  const first = periods.find(({ label }) => label === rawPeriod) ?? latest;
  const allTime = !compare && (rawPeriod === 'all' || !first);
  const activePeriod = allTime ? 'all' : first?.label ?? 'all';
  const alternatives = periods.filter(({ label }) => label !== first?.label);
  const second = alternatives.find(({ label }) => label === params.get('against'))
    ?? alternatives.find(({ startYear }) => first && startYear < first.startYear)
    ?? alternatives[0];
  const basis = params.get('align') === 'appearances' ? 'appearances' : 'date';
  const comparison = compare && first && second ? compareTeamPeriods(first, second, basis) : null;

  if (!matches.length) {
    return <p className="rounded-xl border border-white/10 bg-slate-950/50 p-4 text-sm text-slate-300">No logged appearances yet.</p>;
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Stats view" className="flex gap-1 rounded-lg border border-white/10 bg-slate-950/50 p-1">
          <button type="button" aria-pressed={!compare} className={SEGMENT}
            onClick={() => setStatsParams({ view: null })}>Overview</button>
          {periods.length > 1 ? (
            <button type="button" aria-pressed={compare} className={SEGMENT}
              onClick={() => setStatsParams({ view: 'compare', [field]: first?.label ?? null })}>
              {scope === 'Club' ? 'Compare seasons' : 'Compare years'}
            </button>
          ) : null}
        </div>
        {!compare ? (
          <select aria-label={scope === 'Club' ? 'Season' : 'Year'} value={activePeriod} className={SELECT}
            onChange={(event) => setStatsParams({ [field]: event.target.value })}>
            {periods.map(({ label }) => <option key={label} value={label}>{label}</option>)}
            <option value="all">All time</option>
          </select>
        ) : null}
      </div>

      {comparison && first && second ? (
        <>
          <div className="flex flex-wrap items-end justify-between gap-3 rounded-t-xl border border-white/10 bg-[#101630] p-3 sm:p-4">
            <div className="grid w-full min-w-0 grid-cols-2 gap-2 sm:w-auto sm:gap-3">
              <label className="grid gap-1 text-xs font-medium text-slate-300">
                {scope === 'Club' ? 'Season' : 'Year'}
                <select value={first.label} className={SELECT} onChange={(event) => setStatsParams({ [field]: event.target.value })}>
                  {periods.map(({ label }) => <option key={label} value={label}>{label}</option>)}
                </select>
              </label>
              <label className="grid gap-1 text-xs font-medium text-slate-300">
                Compare with
                <select value={second.label} className={SELECT} onChange={(event) => setStatsParams({ against: event.target.value })}>
                  {alternatives.map(({ label }) => <option key={label} value={label}>{label}</option>)}
                </select>
              </label>
            </div>
            <div role="group" aria-label="Align periods" className="flex flex-wrap gap-1 rounded-lg border border-white/10 bg-slate-950/50 p-1">
              <button type="button" aria-pressed={basis === 'date'} className={SEGMENT}
                onClick={() => setStatsParams({ align: null })}>Same date</button>
              <button type="button" aria-pressed={basis === 'appearances'} className={SEGMENT}
                onClick={() => setStatsParams({ align: 'appearances' })}>Same appearances</button>
            </div>
          </div>
          <TeamStatsComparison comparison={comparison} scope={scope} metric={params.get('metric')}
            through={params.get('through')} onChange={setStatsParams} />
        </>
      ) : <Overview scope={scope} period={allTime ? null : first?.label ?? null} matches={allTime ? matches : first?.matches ?? matches} />}
    </>
  );
}
