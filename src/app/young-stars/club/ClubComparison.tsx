'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { birthday } from '../../lib/careerRace';
import { shareUrl, track } from '../../lib/engagement';
import { clubCutoff, clubDate, clubLimits, clubQuery, clubReport, type ClubLineup, type ClubSelection } from '../../lib/youngClub';
import ShareActions from '../ShareActions';
import GoalStrip from './GoalStrip';

const ClubShare = dynamic(() => import('./ClubShare'));
const group = 'flex rounded-lg border border-white/15 bg-[#0c152d] p-1';
const control = 'min-h-11 flex-auto rounded-md px-2 text-sm font-semibold text-slate-300 transition-colors hover:bg-white/10 aria-pressed:bg-[#bcdcff] aria-pressed:text-[#101c3d]';
const choices = new Map([['mbappe', 'Mbappé'], ['vinicius', 'Vinícius Jr'], ['haaland', 'Haaland'], ['bellingham', 'Bellingham']]);
const modes = [{ mode: 'age', label: 'Same age' }, { mode: 'games', label: 'Same games' }] as const;

export default function ClubComparison({ initial, lineup }: { initial: ClubSelection; lineup: ClubLineup }) {
  const [selection, setSelection] = useState(initial);
  const { player, mode, at } = selection;
  const report = clubReport(lineup, selection);
  const url = shareUrl('/young-stars/club', clubQuery(selection));
  const limits = clubLimits(lineup, player);
  const min = mode === 'age' ? birthday(16) : 1;
  const max = limits[mode];
  const markers = mode === 'age' ? [16, 17, 18, 19, 20].map(birthday) : [1, 10, 25, 50, 100, 150];
  const stops = markers.filter(n => n <= max);
  if (stops.at(-1) !== max) stops.push(max);

  useEffect(() => {
    if (selection === initial) return;
    const timer = window.setTimeout(() => {
      const search = '?' + clubQuery(selection);
      if (window.location.search !== search) window.history.replaceState(null, '', search);
      track('compare');
    }, 180);
    return () => window.clearTimeout(timer);
  }, [selection, initial]);

  function change(next: ClubSelection, dragging = false) {
    const bounds = clubLimits(lineup, next.player);
    const valid: ClubSelection = next.mode === 'age' && bounds.age < birthday(16)
      ? { player: next.player, mode: 'games', at: bounds.games }
      : { ...next, at: Math.min(bounds[next.mode], next.at) };
    setSelection(valid);
    if (!dragging) window.history.replaceState(null, '', '?' + clubQuery(valid));
  }

  return (
    <section aria-label="Compare club goals">
      <div className="grid gap-3 md:grid-cols-[1.75fr_1fr] md:gap-6">
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-slate-200">Compare Yamal with</legend>
          <div className="grid grid-cols-3 rounded-lg border border-white/15 bg-[#0c152d] p-1 lg:grid-cols-[auto_1fr_1fr_1.1fr_1fr_1.25fr]">
            {[{ id: 'all', name: 'All' }, ...lineup.slice(1)].map(({ id, name }) => (
              <button type="button" key={id} className={control} aria-pressed={player === id}
                onClick={() => change({ ...selection, player: id })}>
                {choices.get(id) ?? name}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-slate-200">Compare by</legend>
          <div className={group}>
            {modes.map(choice => (
              <button type="button" key={choice.mode} className={control + ' disabled:opacity-50'}
                aria-pressed={mode === choice.mode} disabled={choice.mode === 'age' && limits.age < birthday(16)}
                onClick={() => mode !== choice.mode && change({ player, mode: choice.mode, at: choice.mode === 'age' ? birthday(18) : 50 })}>
                {choice.label}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="mt-5 overflow-hidden rounded-2xl border border-white/15 bg-[#0c152d] tabular-nums">
        <div className="bg-[#121e3e] px-4 pt-4 pb-1 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <h2 className="text-xl font-bold tracking-tight sm:text-2xl">{report.title}</h2>
            <div className="flex flex-wrap gap-1" role="group" aria-label="Quick cutoffs">
              {stops.map(n => (
                <button type="button" key={n} aria-pressed={n === at} onClick={() => change({ ...selection, at: n })}
                  aria-label={clubCutoff(mode, n)}
                  className="min-h-10 min-w-9 rounded-md px-2 text-sm font-medium text-slate-300 hover:bg-white/10 aria-pressed:bg-white/10 aria-pressed:text-[#ffcf59]">
                  {mode === 'age' ? clubCutoff(mode, n).replace('Age ', '') : n}
                </button>
              ))}
            </div>
          </div>
          <input type="range" aria-label={mode === 'age' ? 'Age cutoff' : 'Club appearances'} min={min}
            max={max} value={at} aria-valuetext={clubCutoff(mode, at)}
            className="h-10 w-full cursor-pointer accent-[#ffcf59]"
            onChange={event => change({ ...selection, at: event.target.valueAsNumber }, true)}
            onPointerUp={() => window.history.replaceState(null, '', '?' + clubQuery(selection))} />
        </div>
        <p className="sr-only" aria-live="polite">{report.summary}</p>
        <ul className="divide-y divide-white/10 px-4 sm:px-6">
          {report.rows.map(row => (
            <li key={row.id} className="grid grid-cols-[1fr_auto] items-center gap-x-5 gap-y-2 py-4 md:grid-cols-[13rem_1fr_4rem] md:py-5">
              <div>
                <h3 className="font-bold tracking-tight sm:text-lg" style={{ color: row.color }}>{row.name}</h3>
                <p className="text-[13px] text-slate-300">
                  {row.context} · <time dateTime={row.date}>{clubDate(row.date)}</time>
                </p>
              </div>
              <span style={{ color: row.color }} className="text-right text-4xl font-bold tracking-tight md:col-start-3">
                {row.total}<span className="sr-only"> goals</span>
              </span>
              <div className="col-span-2 aspect-[640/42] w-full md:col-span-1 md:col-start-2 md:row-start-1">
                <GoalStrip capacity={report.capacity} total={row.total} color={row.color} />
              </div>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-4 py-4 sm:px-6">
          <p className="text-sm text-slate-300">One coloured block per goal · Grouped in fives</p>
          <ShareActions key={url} url={url}>
            {close => <ClubShare report={report} selection={selection} url={url} close={close} />}
          </ShareActions>
        </div>
      </div>
    </section>
  );
}
