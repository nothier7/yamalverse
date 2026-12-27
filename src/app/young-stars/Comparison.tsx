'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import ShareActions from './ShareActions';
import { shareUrl, track } from '../lib/engagement';
import { capMilestones, compareStars, starQuery, type StarSelection } from '../lib/youngStars';
import CapStrip from './CapStrip';

const Share = dynamic(() => import('./Share'));
const players = [
  ['all', 'All'], ['mbappe', 'Mbappé'], ['neymar', 'Neymar'], ['vinicius', 'Vinícius Jr'],
] as const;
const control = 'min-h-11 rounded-md px-1 text-[13px] font-semibold text-slate-300 transition-colors hover:bg-white/10 aria-pressed:bg-[#bcdcff] aria-pressed:text-[#101c3d] sm:text-sm lg:px-4';
const group = 'grid rounded-lg border border-white/15 bg-[#0c152d] p-1';

export default function Comparison({ initial }: { initial: StarSelection }) {
  const [selection, setSelection] = useState(initial);
  const report = compareStars(selection);
  const url = shareUrl('/young-stars', starQuery(selection));

  function change(next: StarSelection) {
    setSelection(next);
    window.history.replaceState(null, '', '?' + starQuery(next));
    track('compare');
  }

  return (
    <section aria-label="Compare players">
      <div className="grid gap-3 sm:grid-cols-[1.1fr_1fr] sm:gap-6">
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-slate-200">Compare Yamal with</legend>
          <div className={group + ' grid-cols-[.65fr_1fr_1fr_1.15fr]'}>
            {players.map(([player, label]) => (
              <button type="button" key={player} className={control} aria-pressed={player === selection.player}
                onClick={() => change({ ...selection, player })}>
                {label}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-slate-200">Caps</legend>
          <div className={group + ' grid-cols-5'}>
            {capMilestones.map(caps => (
              <button type="button" key={caps} className={control} aria-pressed={caps === selection.caps}
                onClick={() => change({ ...selection, caps })}>
                {caps === 1 ? 'Debut' : caps}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="mt-6 overflow-hidden rounded-2xl border border-white/15 bg-[#0c152d] tabular-nums">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 bg-[#121e3e] px-4 py-4 sm:px-6">
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">{report.title}</h2>
          <p className="text-sm text-slate-300">One slot per cap · One dot per goal</p>
        </div>
        <p className="sr-only" aria-live="polite">{report.summary}</p>
        <ul className="divide-y divide-white/10 px-4 sm:px-6">
          {report.rows.map(row => (
            <li key={row.name} className="grid grid-cols-[1fr_auto] items-center gap-x-5 gap-y-2 py-4 md:grid-cols-[13rem_1fr_3rem] md:py-6">
              <div>
                <h3 className="font-bold tracking-tight sm:text-lg">
                  <span style={{ color: row.color }}>{row.name}</span>{' '}
                  <span className="ml-1 text-xs font-medium tracking-normal text-slate-300">{row.team}</span>
                </h3>
                <p className="text-[13px] text-slate-300">
                  <span className="sr-only">Age at cap {selection.caps}: </span>
                  {row.age} · <time dateTime={row.date}>{row.dateLabel}</time>
                </p>
              </div>
              <span style={{ color: row.color }} className="text-right text-4xl font-bold tracking-tight md:col-start-3">
                {row.total}<span className="sr-only"> goals</span>
              </span>
              <div className="col-span-2 aspect-[640/48] w-full md:col-span-1 md:col-start-2 md:row-start-1">
                <CapStrip goals={row.goals} color={row.color} />
                <span className="sr-only">Goals by appearance: {row.goals.join(', ')}</span>
              </div>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-4 py-4 sm:px-6">
          <p className="text-sm text-slate-300">
            Age at cap {selection.caps} · Includes friendlies
            {selection.caps < 20 ? <span className="block">Outlined slots are outside the cutoff.</span> : null}
          </p>
          <ShareActions key={url} url={url}>
            {close => <Share selection={selection} report={report} url={url} close={close} />}
          </ShareActions>
        </div>
      </div>
    </section>
  );
}
