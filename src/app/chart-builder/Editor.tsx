'use client';

import { ChartColumn, ChartLine, Check, ImageDown, Link2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import ShareChartDialog from '../components/ShareChartDialog';
import {
  buildChart, chartMetrics, chartPeriods, chartQuery, chartTeams, readChart,
  type ChartData, type ChartSelection,
} from '../lib/chartBuilder';
import { shareUrl, track } from '../lib/engagement';
import { formatMatchDate, matchHref } from '../lib/matchSummary';
import ChartGraphic, { colors } from './ChartGraphic';

const path = '/chart-builder';
const field = 'mt-1.5 min-h-11 w-full min-w-0 rounded-lg border border-white/20 bg-[#121e3e] px-2 text-sm font-medium text-white transition-colors hover:border-blue-300 focus-visible:outline-2 focus-visible:outline-blue-300 scheme-dark';
const button = 'inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-lg px-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300';
const choice = button + ' text-slate-300 hover:bg-white/10 aria-pressed:bg-[#25416d] aria-pressed:text-white';
const switcher = 'mt-1.5 grid grid-cols-2 gap-1 rounded-xl bg-slate-950/65 p-1';

function ChartValues({ chart }: { chart: ChartData }) {
  const [expanded, setExpanded] = useState(false);
  return <details className="mt-2 text-sm" onToggle={event => setExpanded(event.currentTarget.open)}>
    <summary className="cursor-pointer py-3 text-blue-100 hover:text-white">View chart data</summary>
    {expanded && <div className="max-h-72 overflow-auto rounded-lg bg-slate-950/60">
      <table className="w-full text-right text-xs font-normal tabular-nums">
        <caption className="p-2 text-left text-slate-300">
          {chart.view === 'form' ? 'Per match' : 'Running totals'}{chart.partial ? ' · — not recorded' : ''}
        </caption>
        <thead className="sticky top-0 bg-[#121e3e]">
          <tr><th scope="col" className="p-2 text-left">Match</th>
            {chart.series.map((s, i) => <th scope="col" key={s.key} className="p-2" style={{ color: colors[i] }}>{s.label}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-white/10">
          {chart.matches.map((match, i) => <tr key={match.id}>
            <th scope="row" className="text-left font-medium">
              <Link href={matchHref(match.id)} prefetch={false} className="block p-2 text-blue-200 hover:underline">
                #{i + 1} · {formatMatchDate(match.date, 'full')}
              </Link>
            </th>
            {chart.series.map(s => <td className="p-2" key={s.key}>{s.values[i] ?? '—'}</td>)}
          </tr>)}
        </tbody>
      </table>
    </div>}
  </details>;
}

function Actions({ chart, selection }: { chart: ChartData; selection: ChartSelection }) {
  const [copy, setCopy] = useState<'idle' | 'copied' | 'manual'>('idle');
  const [open, setOpen] = useState(false);
  const url = shareUrl(path, chartQuery(selection));
  const title = 'Lamine Yamal · ' + chart.series.map(s => s.label).join(' & ');

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopy('copied');
      track('copy_link');
    } catch {
      setCopy('manual');
    }
  }

  return <>
    <div className="grid grid-cols-2 gap-2">
      <button type="button" className={button + ' border border-white/20 text-blue-100 hover:bg-white/10'} onClick={copyLink}>
        {copy === 'copied' ? <Check size={16}/> : <Link2 size={16}/>}
        {copy === 'copied' ? 'Copied' : 'Copy link'}
      </button>
      <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}
        className={button + ' bg-blue-200 text-blue-950 hover:bg-blue-100'}>
        <ImageDown size={17}/>Export PNG
      </button>
    </div>
    <span role="status" className="sr-only">{copy === 'copied' ? 'Chart link copied' : ''}</span>
    {copy === 'manual' && <label className="mt-3 block text-sm text-slate-300">Copy this chart link
      <input readOnly className={field} value={url} onFocus={event => event.target.select()}/>
    </label>}
    {open && <ShareChartDialog close={() => setOpen(false)} title={title}
      filename={`yamal-${chart.series.map(s => s.key).join('-')}-${chart.view}-${selection.through}.png`}
      text={[title, chart.team, chart.period, url].join(' · ')}>
      <ChartGraphic chart={chart}/>
    </ShareChartDialog>}
  </>;
}

export default function Editor({ rows, initial }: { rows: ChartData['matches']; initial: ChartSelection }) {
  const [selection, setSelection] = useState(initial);
  const chart = buildChart(rows, selection);
  const pinned = selection.through !== String(rows.at(-1)?.id)
    && rows.find(row => String(row.id) === selection.through);
  const fields = [
    { key: 'metric', label: 'Metric', options: chartMetrics },
    { key: 'compare', label: 'Compare with', options: [
      { key: 'none', label: 'None' }, ...chartMetrics.filter(m => m.key !== selection.metric),
    ] },
    { key: 'team', label: 'Team', options: chartTeams },
    { key: 'period', label: 'Period', options: chartPeriods(rows) },
  ] as const;
  const caption = chart.series.map(s => s.label + ': ' + (s.total ?? 'unavailable')
    + ' across ' + s.coverage + ' of ' + chart.matches.length + ' matches.').join(' ');

  function update(key: keyof ChartSelection, value: string) {
    const change = { ...selection, [key]: value };
    if (key === 'metric' && value === selection.compare) change.compare = selection.metric;
    const next = readChart(change, rows);
    setSelection(next);
    window.history.replaceState(null, '', path + '?' + chartQuery(next));
    track('filter');
  }

  return <div className="grid min-w-0 grid-cols-1 items-start gap-4 text-sm font-semibold md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:grid-rows-[auto_auto_1fr] md:gap-x-7 md:gap-y-5 lg:gap-x-12">
    <div className="grid min-w-0 grid-cols-2 gap-3 sm:gap-4">
      {fields.map(({ key, label, options }, i) => <label key={key} className="min-w-0">
        {i < 2 && <span aria-hidden="true" className="mr-1.5 inline-block size-2 rounded-full align-middle"
          style={{ background: colors[i] }}/>}
        {label}
        <select value={selection[key]} className={field} onChange={event => update(key, event.target.value)}>
          {options.map(option => <option key={option.key} value={option.key}>{option.label}</option>)}
        </select>
      </label>)}
      {pinned && <p className="col-span-2 text-sm font-normal text-slate-300">
        Through {formatMatchDate(pinned.date, 'full')}.{' '}
        <button type="button" onClick={() => update('through', '')} className="text-blue-200 underline">Include latest matches</button>
      </p>}
    </div>
    <figure className="mx-auto w-full min-w-0 max-w-[36rem] overflow-hidden rounded-2xl border border-white/15 bg-[#0c152d] md:col-start-2 md:row-start-1 md:row-span-3 md:mr-0">
      {chart.hasData ? <>
        <svg viewBox="0 0 720 720" width="720" height="720" role="img" aria-label={caption}
          className="block h-auto w-full font-normal">
          <ChartGraphic chart={chart}/>
        </svg>
        <figcaption role="status" className="sr-only">{chart.team}, {chart.period}. {caption}</figcaption>
      </> : <p role="status" className="grid min-h-40 place-items-center p-6 text-center text-slate-300">
        {chart.matches.length ? 'No recorded values. Choose another metric or period.' : 'No appearances. Try another team or period.'}
      </p>}
    </figure>
    <div className="grid min-w-0 gap-3 md:col-start-1 md:gap-4">
      <fieldset>
        <legend>Chart type</legend>
        <div className={switcher}>
          <button type="button" aria-pressed={selection.style === 'line'} className={choice} onClick={() => update('style', 'line')}>
            <ChartLine size={17}/> Line
          </button>
          <button type="button" aria-pressed={selection.style === 'bar'} className={choice} onClick={() => update('style', 'bar')}>
            <ChartColumn size={17}/> Bars
          </button>
        </div>
      </fieldset>
      <fieldset>
        <legend>Values</legend>
        <div className={switcher}>
          <button type="button" aria-pressed={selection.view === 'form'} className={choice} onClick={() => update('view', 'form')}>Per match</button>
          <button type="button" aria-pressed={selection.view === 'total'} className={choice} onClick={() => update('view', 'total')}>Running total</button>
        </div>
      </fieldset>
    </div>
    <div className="min-w-0 border-t border-white/15 pt-4 md:col-start-1 md:pt-5">
      {chart.hasData && <Actions chart={chart} selection={selection} key={chartQuery(selection).toString()}/>}
      <div className="mt-3 space-y-1.5 text-sm leading-relaxed font-normal text-slate-300">
        {chart.partial && <p>× marks missing data. Totals include only matches with a recorded value.</p>}
        {chart.usesAssists && <p>Assists follow the <Link className="text-blue-200 underline underline-offset-2" href="/methodology#assists">Opta definition</Link>.</p>}
        <p>Source: <Link className="text-blue-200 hover:underline" href="/matches">Yamalverse match log →</Link></p>
      </div>
      {chart.hasData && <ChartValues chart={chart}/>}
    </div>
  </div>;
}
