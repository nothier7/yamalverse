'use client';

import { ChevronDown } from 'lucide-react';
import Link from 'next/link';
import TeamCrest from '../components/TeamCrest';
import { useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { formatMatchDate } from '../lib/matchSummary';
import {
  buildProgression, competitionLabel, getMilestones, getProgressionOptions, PROGRESSION_METRICS,
  readProgressionFilters, selectProgressionMatches,
  type ProgressionMatch, type ProgressionMetric, type ProgressionPeriod, type ProgressionPoint, type ProgressionView,
} from '../lib/progression';
import ProgressionChart from './ProgressionChart';
import ProgressionMatchPanel from './ProgressionMatchPanel';

const EMPTY: ProgressionMatch[] = [];
const MODES = [{ key: 'form', label: 'Form' }, { key: 'career', label: 'Career totals' }] as const;
const METRICS = ['ga', 'goals', 'assists', 'dribbles'] as const;
const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300';
const CONTROL = `rounded-lg border border-white/10 bg-slate-950/50 px-3 py-2.5 text-sm text-slate-100 ${FOCUS}`;
const NUMBER = new Intl.NumberFormat('en', { maximumFractionDigits: 1 });

function periodKey(period: ProgressionPeriod) {
  return period.kind === 'all' ? 'all' : `${period.kind}:${period.value}`;
}

function periodLabel(period: ProgressionPeriod) {
  return period.kind === 'all' ? 'All time' : String(period.value);
}

function updateQuery(change: (params: URLSearchParams) => void) {
  const url = new URL(window.location.href);
  change(url.searchParams);
  window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
}

function setPeriod(value: string) {
  updateQuery((params) => {
    params.delete('period');
    params.delete('season');
    params.delete('year');
    if (value === 'all') params.set('period', 'all');
    else if (value.startsWith('season:')) params.set('season', value.slice(7));
    else if (value.startsWith('year:')) params.set('year', value.slice(5));
  });
}

function toggleCompetition(value: string, competitions: readonly string[]) {
  updateQuery((params) => {
    params.delete('comp');
    const selected = competitions.includes(value) ? competitions.filter((entry) => entry !== value) : [...competitions, value];
    for (const competition of selected) params.append('comp', competition);
  });
}

function ProgressionControls({ period, selected, options }: {
  period: ProgressionPeriod;
  selected: string[];
  options: ReturnType<typeof getProgressionOptions>;
}) {
  const label = selected.length === 1 ? competitionLabel(selected[0])
    : selected.length > 1 ? `${selected.length} competitions` : 'All competitions';
  const needsMissingOption = (period.kind === 'season' && !options.seasons.includes(period.value))
    || (period.kind === 'year' && !options.years.includes(period.value));

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <select aria-label="Period" className={`${CONTROL} scheme-dark`}
        value={periodKey(period)} onChange={(event) => setPeriod(event.target.value)}>
        <option value="all">All time</option>
        {needsMissingOption && <option value={periodKey(period)}>{periodLabel(period)}</option>}
        {options.seasons.length > 0 && (
          <optgroup label="Seasons">
            {options.seasons.map((season) => <option key={season} value={`season:${season}`}>{season}</option>)}
          </optgroup>
        )}
        {options.years.length > 0 && (
          <optgroup label="Calendar years">
            {options.years.map((year) => <option key={year} value={`year:${year}`}>{year}</option>)}
          </optgroup>
        )}
      </select>
      {options.competitions.length > 0 && (
        <details className="group relative">
          <summary className={`${CONTROL} flex max-w-52 cursor-pointer list-none items-center gap-2 [&::-webkit-details-marker]:hidden`}>
            <span className="truncate">{label}</span>
            <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-slate-400 group-open:rotate-180" />
          </summary>
          <div className="absolute end-0 z-20 mt-1.5 w-56 rounded-xl border border-white/15 bg-[#141b37] p-2 shadow-xl">
            <div className="flex items-center justify-between gap-2 border-b border-white/10 px-2 py-1.5">
              <span className="text-xs font-semibold text-slate-300">Competitions</span>
              <button type="button" disabled={!selected.length} className={`rounded-sm px-1 py-0.5 text-xs text-indigo-200 disabled:opacity-40 ${FOCUS}`}
                onClick={() => updateQuery((query) => query.delete('comp'))}>Clear</button>
            </div>
            <div className="mt-1 max-h-56 overflow-y-auto">
              {options.competitions.map((competition) => (
                <label key={competition} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm text-slate-100 hover:bg-white/10">
                  <input type="checkbox" checked={selected.includes(competition)}
                    onChange={() => toggleCompetition(competition, selected)} className={`size-4 accent-indigo-400 ${FOCUS}`} />
                  <span>{competitionLabel(competition)}</span>
                </label>
              ))}
            </div>
          </div>
        </details>
      )}
    </div>
  );
}

function ChartLegend({ metric, view }: { metric: ProgressionMetric; view: ProgressionView }) {
  const plottedMetrics: readonly ProgressionMetric[] = metric === 'ga' && view === 'form' ? ['goals', 'assists'] : [metric];
  return (
    <ul aria-label="Chart legend" className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-300">
      {plottedMetrics.map((entry) => (
        <li key={entry} className="flex items-center gap-1.5">
          <span aria-hidden="true" className="size-2 rounded-sm" style={{ backgroundColor: PROGRESSION_METRICS[entry].color }} />
          {PROGRESSION_METRICS[entry].label}
        </li>
      ))}
      {view === 'form' && (
        <li className="flex items-center gap-1.5">
          <span aria-hidden="true" className="w-3 border-t border-dashed border-[#f0dbab]" />
          5-match average
        </li>
      )}
    </ul>
  );
}

function MatchLog({ points, activeIndex, onSelect }: {
  points: ProgressionPoint[];
  activeIndex: number;
  onSelect: (index: number) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  return (
    <details onToggle={(event) => setExpanded(event.currentTarget.open)}
      className="rounded-xl border border-white/10 bg-[#111633]">
      <summary className={`cursor-pointer rounded-xl px-4 py-3 font-medium text-slate-200 marker:text-indigo-300 ${FOCUS}`}>
        Match log <span className="ml-1 text-sm font-normal text-slate-400">{points.length} appearances</span>
      </summary>
      {expanded && (
        <div className="max-h-[28rem] overflow-auto border-t border-white/10">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 bg-[#161d38] text-xs text-slate-300">
              <tr>
                <th scope="col" className="px-3 py-2 sm:px-4">Match</th>
                <th scope="col" className="p-2 text-right" title="Goals">G</th>
                <th scope="col" className="p-2 text-right" title="Assists">A</th>
                <th scope="col" className="px-3 py-2 text-right">Dribbles</th>
                <th scope="col" className="pe-3 text-right sm:pe-4">Min</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {points.toReversed().map(({ match }, reverseIndex) => {
                const index = points.length - reverseIndex - 1;
                return (
                  <tr key={match.id} className={index === activeIndex ? 'bg-indigo-300/10' : undefined}>
                    <td className="px-3 py-1.5 sm:px-4">
                      <button type="button" aria-pressed={index === activeIndex} onClick={() => onSelect(index)}
                        className={`rounded-sm py-1 text-left text-indigo-100 hover:text-white ${FOCUS}`}>
                        <time dateTime={match.date} className="mr-2 inline-block text-xs text-slate-400">{formatMatchDate(match.date, 'full')}</time>
                        <span className="inline-flex items-center gap-1.5 align-middle">
                          <TeamCrest team={match.opponent} /> {match.opponent || 'Unknown opponent'}
                        </span>
                      </button>
                    </td>
                    <td className="p-2 text-right tabular-nums">{match.goals ?? '–'}</td>
                    <td className="p-2 text-right tabular-nums">{match.assists ?? '–'}</td>
                    <td className="px-3 text-right tabular-nums">{match.take_ons_successful ?? '–'}</td>
                    <td className="pe-3 text-right tabular-nums sm:pe-4">{match.minutes ?? '–'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </details>
  );
}

export default function ProgressionPageClient({ matches }: { matches: ProgressionMatch[] | null }) {
  const params = useSearchParams();
  const rows = matches ?? EMPTY;
  const options = useMemo(() => getProgressionOptions(rows), [rows]);
  const filters = useMemo(() => readProgressionFilters(params, options), [params, options]);
  const filtered = useMemo(() => selectProgressionMatches(rows, filters), [rows, filters]);
  const { points, total, coverage } = useMemo(() => buildProgression(filtered, filters.metric), [filtered, filters.metric]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const selectedIndex = points.findIndex(({ match }) => match.id === selectedId);
  const activeIndex = selectedIndex < 0 ? points.length - 1 : selectedIndex;
  const selected = points[activeIndex];
  const latestAverage = points.at(-1)?.average;
  const { view, metric, period, competitions } = filters;
  const metricInfo = PROGRESSION_METRICS[metric];
  const isForm = view === 'form';
  const milestones = isForm ? [] : getMilestones(points, metric);

  function onSelect(index: number) {
    const id = points[index]?.match.id;
    if (id !== undefined) setSelectedId(id);
  }

  function changeView(value: ProgressionView) {
    updateQuery((query) => query.set('view', value));
  }

  function changeMetric(value: ProgressionMetric) {
    updateQuery((query) => query.set('metric', value));
  }

  return (
    <main className="relative z-10 mx-auto grid w-full max-w-6xl gap-5 px-4 pt-7 pb-14 text-white sm:px-6 sm:pt-10">
      <header className="flex flex-wrap items-end justify-between gap-x-5 gap-y-4">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.16em] text-indigo-200 uppercase">Lamine Yamal</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">Progression</h1>
          <p className="mt-1.5 text-sm text-slate-300">Match-by-match form and career totals. <Link className="text-indigo-200 hover:underline" href="/yamal-vs-messi">Compare with Messi</Link> or <Link className="text-indigo-200 hover:underline" href="/yamal-vs-ronaldo">Ronaldo →</Link></p>
        </div>
        {matches && <ProgressionControls period={period} selected={competitions} options={options} />}
      </header>

      {!matches ? (
        <div role="alert" className="rounded-xl border border-white/10 bg-[#111633] p-5">
          <p className="text-slate-200">The match log couldn’t load.</p>
          <button type="button" onClick={() => window.location.reload()}
            className={`mt-2 rounded-sm text-sm text-indigo-200 underline underline-offset-4 ${FOCUS}`}>Try again</button>
        </div>
      ) : (
        <>
          <section aria-labelledby="progression-view-title" className="min-w-0 rounded-2xl border border-white/10 bg-[#101630] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div className="inline-flex gap-1 rounded-lg border border-white/10 bg-[#0b1027] p-1" role="group" aria-label="Chart view">
                {MODES.map(({ key, label }) => (
                  <button type="button" key={key} aria-pressed={view === key} onClick={() => changeView(key)}
                    className={`rounded-md px-3 py-1.5 text-sm font-medium ${view === key ? 'bg-indigo-200 text-indigo-950' : 'text-slate-300 hover:bg-white/10'} ${FOCUS}`}>
                    {label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Statistic">
                {METRICS.map((key) => (
                  <button key={key} type="button" aria-label={PROGRESSION_METRICS[key].label} aria-pressed={metric === key}
                    onClick={() => changeMetric(key)}
                    className={`rounded-md border px-2.5 py-1.5 text-sm ${metric === key ? 'border-indigo-200/35 bg-indigo-200/10 text-indigo-100' : 'border-transparent text-slate-400 hover:bg-white/10 hover:text-white'} ${FOCUS}`}>
                    {PROGRESSION_METRICS[key].short}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-3 py-4">
              <div>
                <h2 id="progression-view-title" className="text-sm font-medium text-slate-300">
                  {metricInfo.label} {isForm ? 'by match' : 'over time'}
                </h2>
                {coverage > 0 && (
                  <p className="mt-1 flex items-baseline gap-x-2 text-sm text-slate-300">
                    <span className="text-3xl leading-none font-semibold tracking-tight text-white tabular-nums">{NUMBER.format(total)}</span>
                    <span>{metricInfo.label.toLowerCase()} in {coverage} {coverage === 1 ? 'match' : 'matches'}</span>
                  </p>
                )}
                <p className="mt-1.5 text-xs text-slate-400">{periodLabel(period)}{coverage < points.length ? ` · ${coverage} of ${points.length} matches have data` : ''}</p>
              </div>
              {isForm && latestAverage != null && (
                <p className="rounded-md bg-[#f0dbab]/8 px-2.5 py-1.5 text-xs text-slate-200">
                  Last 5: <span className="font-semibold text-[#f0dbab] tabular-nums">{NUMBER.format(latestAverage)}</span> per match
                </p>
              )}
            </div>

            {!selected ? (
              <p className="rounded-lg border border-white/10 p-4 text-sm text-slate-300">No matches for this period and competition selection.</p>
            ) : (
              <div className="grid min-w-0 gap-5 md:grid-cols-[minmax(0,1fr)_15rem] lg:grid-cols-[minmax(0,1fr)_16rem]">
                <div className="min-w-0">
                  {coverage ? (
                    <>
                      <div className="mb-2"><ChartLegend metric={metric} view={view} /></div>
                      <ProgressionChart points={points} activeIndex={activeIndex} metric={metric} view={view} setActive={onSelect} />
                      {milestones.length > 0 && (
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                          <span>Milestones</span>
                          {milestones.map(({ index, value }) => (
                            <button key={value} type="button" onClick={() => onSelect(index)}
                              title={formatMatchDate(points[index].match.date, 'full')}
                              className={`rounded-full border border-[#f0dbab]/25 px-2 py-1 text-[#f0dbab] hover:bg-[#f0dbab]/10 ${FOCUS}`}>
                              {value} {metric === 'ga' ? 'G+A' : metricInfo.short.toLowerCase()}
                            </button>
                          ))}
                        </div>
                      )}
                      <p className="mt-2 text-xs text-slate-400">Select a match on the chart or use the previous and next controls.</p>
                    </>
                  ) : (
                    <p className="rounded-lg border border-white/10 p-4 text-sm text-slate-300">No {metricInfo.label.toLowerCase()} recorded in this selection.</p>
                  )}
                </div>
                <ProgressionMatchPanel point={selected} index={activeIndex} count={points.length}
                  metric={metric} view={view} onSelect={onSelect} />
              </div>
            )}
          </section>
          {points.length > 0 && <MatchLog points={points} activeIndex={activeIndex} onSelect={onSelect} />}
        </>
      )}
    </main>
  );
}
