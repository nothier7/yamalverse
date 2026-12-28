'use client';

import Link from 'next/link';
import { useState } from 'react';
import { teamName } from '../lib/footballNames';
import type { RecipientDuel } from '../lib/recipientKeepers';
import { pickRecipient, type PitchSelection } from '../lib/recipientPitch';
import type { SiteLanguage } from '../lib/siteLanguages';
import { gameDate, gameHref } from '../localizedGames/matchText';
import { resultText } from '../shot-map/geometry';
import KeeperNet from './KeeperNet';
import { keeperLabels } from './keeperLabels';
import { recipientMapLabels } from './recipientMapLabels';
import { symbols } from './shotSymbols';

const arrow = 'size-11 shrink-0 cursor-pointer rounded-full border border-white/20 text-xl hover:bg-white/10 focus-visible:outline-teal-200 disabled:cursor-default disabled:opacity-35';
const evidence = 'inline-flex min-h-11 items-center text-teal-200 hover:underline focus-visible:outline-2';
type Outcome = 'all' | RecipientDuel['outcome'];

export default function KeeperExplorer({ duels, locale }: { duels: RecipientDuel[]; locale: SiteLanguage }) {
  const [filter, setFilter] = useState<Outcome>('all');
  const [selection, select] = useState<PitchSelection>();
  const t = keeperLabels[locale], m = recipientMapLabels[locale];
  const saves = duels.filter(d => d.outcome === 'saved').length;
  const totals = { all: duels.length, saved: saves, goals: duels.length - saves };
  const labels = { all: m.all, saved: t.saves, goals: t.goals };
  const options: Outcome[] = ['all', 'saved', 'goals'];
  const visible = filter === 'all' || !totals[filter] ? duels : duels.filter(d => d.outcome === filter);
  const shot = visible.find(d => d.key === selection?.key) ?? visible[0];
  if (!shot) return <p role="status" className="mt-4 text-sm text-slate-300">{t.none}</p>;
  const index = visible.indexOf(shot);
  function step(i: number) {
    const duel = visible[(i + visible.length) % visible.length];
    select({ kind: 'step', key: duel.key });
  }
  return <div>
    <div role="group" aria-label={t.goal} className="flex flex-wrap gap-1.5">
      {options.map(option => <button key={option} type="button" aria-pressed={filter === option} disabled={!totals[option]}
        className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-1 rounded-lg border border-white/10 px-2 text-xs text-slate-200 enabled:hover:bg-white/10 focus-visible:outline-teal-200 disabled:cursor-default disabled:opacity-50 aria-pressed:border-teal-200/60 aria-pressed:bg-teal-300/10 aria-pressed:text-teal-100 sm:gap-2 sm:px-3 sm:text-sm"
        onClick={() => { setFilter(option); select(undefined); }}>
        {option !== 'all' && <svg aria-hidden className="size-3.5 sm:size-4" viewBox="-10 -10 20 20">
          <path d={'M0 0' + symbols[option].path} fill={symbols[option].color} />
        </svg>}
        {labels[option]}<b className="font-semibold text-white">{totals[option]}</b>
      </button>)}
    </div>
    <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-2">
      <h4 className="text-sm font-medium">{t.goal}</h4>
      <span className="text-xs text-slate-300">{t.facing}</span>
    </div>
    <KeeperNet duels={visible} focus={shot} onClick={event => {
      const box = event.currentTarget.getBoundingClientRect();
      const tap = { x: event.clientX - box.left, y: event.clientY - box.top, width: box.width };
      select(current => pickRecipient(visible, tap, current));
    }} />
    {visible.length > 1 && <p className="text-xs text-slate-300">{m.tip}</p>}
    <div className="mt-3 flex items-center gap-2 border-t border-white/10 pt-3">
      <button type="button" className={arrow} disabled={visible.length < 2} aria-label={m.previous}
        onClick={() => step(index - 1)}>←</button>
      <input type="range" min={1} max={visible.length} value={index + 1} disabled={visible.length < 2}
        className="h-11 min-w-0 flex-1 cursor-pointer accent-teal-300 focus-visible:outline-teal-200 disabled:opacity-50"
        aria-label={m.shot} aria-valuetext={[index + 1, shot.shooter, shot.minute, shot.keeper].join(' · ')}
        onChange={e => step(e.currentTarget.valueAsNumber - 1)} />
      <span className="text-xs tabular-nums text-slate-300">{index + 1} / {visible.length}</span>
      <button type="button" className={arrow} disabled={visible.length < 2} aria-label={m.next}
        onClick={() => step(index + 1)}>→</button>
    </div>
    <div aria-live="polite" aria-atomic="true" className="mt-2">
      <div className="flex flex-wrap items-baseline justify-between gap-1.5">
        <h4 className="text-lg font-semibold tracking-tight">{shot.shooter} · {shot.minute}</h4>
        <span className="text-sm font-semibold" style={{ color: symbols[shot.outcome].color }}>
          {shot.outcome === 'saved' ? resultText[locale].saved : resultText[locale].goal}
        </span>
      </div>
      <p className="mt-0.5 text-sm text-slate-300">{t.versus} <strong className="font-medium text-white">{shot.keeper}</strong></p>
      <Link prefetch={false} href={gameHref(shot.match, locale)}
        className="mt-1 flex min-h-11 flex-wrap items-center gap-x-1.5 py-1 text-sm text-teal-200 hover:underline focus-visible:outline-2">
        {teamName(shot.opponent, locale)} · <time dateTime={shot.date}>{gameDate(shot.date, locale, true)}</time> →
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-x-3 border-t border-white/10 text-xs text-slate-300">
        <span>{m.pass}: <a className={evidence} href={shot.passUrl}>{shot.source} ↗</a></span>
        <span>{m.shot}: <a className={evidence} href={shot.shotUrl}>{shot.model} ↗</a></span>
        <a className={evidence} href={shot.keeperUrl}>{shot.basis === 'event' ? t.direct : t.lineup} ↗</a>
      </div>
    </div>
  </div>;
}
