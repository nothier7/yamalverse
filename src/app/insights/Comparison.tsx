'use client';

import { useState } from 'react';
import type { europeanAnalysis, finalsAnalysis } from '../lib/insights';

type Props = { kind: 'europe'; data: ReturnType<typeof europeanAnalysis> }
  | { kind: 'finals' | 'clasico'; data: ReturnType<typeof finalsAnalysis>['teams'] };

export default function Comparison(props: Props) {
  const [paired, setPaired] = useState(false);
  const [per90, setPer90] = useState(props.kind !== 'finals');
  const rows = props.kind === 'europe' ? (paired ? props.data.paired : props.data.all) : props.data;
  const series = rows.map(row => {
    const measure = (n: number | null) => per90 ? n !== null && row.minutes ? n * 90 / row.minutes : null : n;
    return { ...row, g: measure(row.goals), a: measure(row.assists), value: measure(row.contributions) };
  });
  const max = Math.max(...series.map(row => row.value ?? 0), 0.01);
  const value = (n: number | null) => n === null ? '–' : per90 ? n.toFixed(2) : n;
  return (
    <figure className="my-8 border-y border-white/20 py-5 text-sm text-white">
      <figcaption className="flex flex-wrap items-center justify-between gap-3">
        <span className="font-semibold">Goals + assists{per90 ? ' per 90' : ''}</span>
        <span className="flex rounded-lg bg-slate-950/70 p-1">
          {['Totals', 'Per 90'].map(label => (
            <button key={label} type="button" onClick={() => setPer90(label === 'Per 90')} aria-pressed={per90 === (label === 'Per 90')}
              className="cursor-pointer rounded-md px-3 py-2 font-medium text-slate-300 aria-pressed:bg-[#303a66] aria-pressed:text-white">
              {label}
            </button>
          ))}
        </span>
      </figcaption>
      <div aria-live="polite" className="space-y-5 py-5 tabular-nums">
        {series.map(row => (
          <div key={row.name}>
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-semibold">{row.name}</span>
              <span className="text-xs text-slate-300">{row.appearances} games · {row.minutes ?? '–'} min</span>
              <strong className="ms-auto text-lg">{value(row.value)}</strong>
            </div>
            <div className="my-1.5 flex h-3 overflow-hidden rounded-sm bg-white/10" aria-hidden="true">
              {row.value !== null && <>
                <div className="bg-sky-300" style={{ width: `${100 * (row.g ?? 0) / max}%` }} />
                <div className="bg-rose-300" style={{ width: `${100 * (row.a ?? 0) / max}%` }} />
              </>}
            </div>
            <div className="flex gap-4 text-xs font-medium">
              <span className="text-sky-200">Goals: {value(row.g)}</span>
              <span className="text-rose-200">Assists: {value(row.a)}</span>
            </div>
          </div>
        ))}
      </div>
      {props.kind === 'europe' && props.data.seasons.length > 0 && (
        <label className="flex cursor-pointer items-start gap-2 border-t border-white/10 pt-4">
          <input type="checkbox" checked={paired} onChange={event => setPaired(event.target.checked)} className="mt-0.5 size-4 accent-indigo-300" />
          <span>Only seasons with appearances in both phases
            <span className="mt-1 block text-xs text-slate-300">{props.data.seasons.join(' · ')}</span>
          </span>
        </label>
      )}
    </figure>
  );
}
