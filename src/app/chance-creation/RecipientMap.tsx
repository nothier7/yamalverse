'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { competitionName, teamName } from '../lib/footballNames';
import { pickRecipient, recipientPitch, type PitchSelection } from '../lib/recipientPitch';
import type { RecipientShot } from '../lib/recipientShots';
import type { SiteLanguage } from '../lib/siteLanguages';
import { gameDate, gameHref } from '../localizedGames/matchText';
import { decimal } from '../shooting/labels';
import { frames, resultText } from '../shot-map/geometry';
import { chanceLabels } from './labels';
import { recipientMapLabels } from './recipientMapLabels';
import { shotPaths, symbols } from './shotSymbols';

type Outcome = RecipientShot['outcome'];
type Filter = 'all' | Outcome;
const filters: Filter[] = ['all', 'goals', 'saved', 'blocked', 'woodwork', 'missed'];

function SymbolKey({ outcome }: { outcome: Outcome }) {
  return <svg aria-hidden className="size-4 shrink-0" viewBox="-10 -10 20 20">
    <path fill={symbols[outcome].color} fillRule="evenodd" d={'M0 0' + symbols[outcome].path} />
  </svg>;
}

const { width, height, lines } = frames.pitch;
const field = <>
  <rect x="20" y="24" width="680" height="525" fill="#0e3044" />
  {Array.from({ length: 5 }, (_, i) =>
    <rect key={i} x="20" y={24 + i * 105} width="680" height="52.5" fill="#8fcdc4" opacity=".055" />)}
  <path d={lines} stroke="#6799a6" strokeWidth="2" strokeLinejoin="round" fill="none" />
  <path d="M323.4 24V7H396.6V24" stroke="#b7dce0" strokeWidth="3" fill="none" />
</>;

type Marks = ReturnType<typeof recipientPitch>['marks'];

function Markers({ marks }: { marks: Marks }) {
  const paths = shotPaths(marks);
  return (['missed', 'blocked', 'saved', 'woodwork', 'goals'] satisfies Outcome[]).map(outcome =>
    paths[outcome] && <path key={outcome} d={paths[outcome]} fill={symbols[outcome].color}
      fillOpacity={outcome === 'goals' ? 1 : 0.82} stroke="#0b1932" strokeWidth="1.5" />);
}

const link = 'inline-flex min-h-11 items-center gap-1 text-sm text-teal-200 hover:underline focus-visible:outline-2';
const button = 'size-11 cursor-pointer rounded-full border border-white/15 text-xl hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-teal-200 disabled:cursor-default disabled:opacity-40';

function outcomeText(outcome: Outcome, locale: SiteLanguage) {
  const result = resultText[locale];
  return { goals: result.goal, saved: result.saved, blocked: result.blocked,
    woodwork: result.post, missed: recipientMapLabels[locale].missed }[outcome];
}

function ShotDetails({ shot, locale, mapped }: { shot: RecipientShot; locale: SiteLanguage; mapped: boolean }) {
  const t = recipientMapLabels[locale];
  const xg = shot.model && shot.xg !== null && shot.xg >= 0 && shot.xg <= 1 ? decimal(shot.xg, locale) : '—';
  return <div aria-live="polite" aria-atomic="true">
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h3 className="text-xl font-semibold tracking-tight text-balance sm:text-2xl">{shot.name}</h3>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm font-medium">
          <strong>{shot.minute}</strong>
          <span className="flex items-center gap-1" style={{ color: symbols[shot.outcome].color }}>
            <SymbolKey outcome={shot.outcome} />{outcomeText(shot.outcome, locale)}
          </span>
          {!mapped && <span className="text-xs text-amber-200">{t.missing}</span>}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <span className="block text-xs text-slate-300">xG</span>
        <strong className="text-2xl font-semibold tracking-tight sm:text-3xl">{xg}</strong>
      </div>
    </div>
    <Link prefetch={false} href={gameHref(shot.match, locale)} className="mt-3 block min-h-11 py-1 text-sm font-medium hover:underline focus-visible:outline-2">
      {teamName(shot.team, locale)} – {teamName(shot.opponent, locale)} <span className="text-teal-200">→</span>
      <span className="mt-1 block text-xs font-normal text-slate-300">
        <time dateTime={shot.date}>{gameDate(shot.date, locale, true)}</time> · {competitionName(shot.competition, locale)}
      </span>
    </Link>
    <div className="mt-2 flex flex-wrap justify-between gap-x-2 border-t border-white/10 text-xs text-slate-300">
      <span>{t.pass}: <a href={shot.sourceUrl} className={link}>{shot.source}{shot.modelMinute && ' ' + shot.minute} ↗</a></span>
      {shot.model && <span>{t.shot}: {shot.modelUrl
        ? <a href={shot.modelUrl} className={link}>{shot.model}{shot.modelMinute && ' ' + shot.modelMinute} ↗</a> : shot.model}</span>}
    </div>
  </div>;
}

export default function RecipientMap({ shots, locale }: { shots: RecipientShot[]; locale: SiteLanguage }) {
  const t = recipientMapLabels[locale], labels = chanceLabels[locale];
  const [filter, setFilter] = useState<Filter>('all');
  const [selection, select] = useState<PitchSelection>();
  const counts = useMemo(() => {
    const tally = { all: shots.length, goals: 0, saved: 0, blocked: 0, woodwork: 0, missed: 0 };
    for (const shot of shots) tally[shot.outcome]++;
    return tally;
  }, [shots]);
  const active = counts[filter] ? filter : 'all';
  const visible = useMemo(() => active === 'all' ? shots : shots.filter(s => s.outcome === active), [active, shots]);
  const { marks, missing } = useMemo(() => recipientPitch(visible), [visible]);
  const markers = useMemo(() => <Markers marks={marks} />, [marks]);
  const shot = visible.find(s => s.key === selection?.key) ?? visible.find(s => s.key === marks[0]?.key) ?? visible[0];
  if (!shot) return <p role="status" className="my-5 text-sm text-slate-300">{labels.empty}</p>;
  const point = marks.find(mark => mark.key === shot.key);
  const index = visible.indexOf(shot);
  const nextMissing = missing[missing.indexOf(shot) + 1] ?? missing[0];
  const step = (target: RecipientShot) => select({ kind: 'step', key: target.key });
  return <div className="@container mt-4">
    <div role="group" aria-label={labels.outcomes} className="grid grid-cols-3 gap-1.5 @2xl:grid-cols-6">
      {filters.map(option => <button type="button" key={option} aria-pressed={active === option} disabled={!counts[option]}
        className="flex min-h-12 min-w-0 cursor-pointer flex-col items-center justify-center gap-x-2 rounded-lg border border-white/10 bg-white/3 py-1 text-xs text-slate-300 motion-safe:transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-teal-200 disabled:cursor-default disabled:opacity-45 aria-pressed:border-teal-200/70 aria-pressed:bg-teal-300/10 aria-pressed:text-teal-100 @4xl:flex-row @4xl:text-sm"
        onClick={() => {
          if (active !== option) { setFilter(option); select(undefined); }
        }}>
        <span className="flex items-center gap-1 text-base font-semibold text-white">
          {option !== 'all' && <SymbolKey outcome={option} />}{counts[option]}
        </span>
        <span className="max-w-full [overflow-wrap:anywhere]">{option === 'all' ? t.all : labels[option]}</span>
      </button>)}
    </div>
    <div className="mt-3 grid items-center gap-3 @2xl:grid-cols-[1.75fr_1fr] @2xl:gap-5">
      <div className="min-w-0">
        {marks.length ? <svg aria-hidden viewBox={'0 0 ' + width + ' ' + height}
          className="block w-full cursor-crosshair touch-pan-y touch-pinch-zoom select-none"
          onClick={event => {
            const box = event.currentTarget.getBoundingClientRect();
            const tap = { x: event.clientX - box.left, y: event.clientY - box.top, width: box.width };
            select(current => pickRecipient(marks, tap, current));
          }}>
          {field}
          {markers}
          {marks.every(mark => mark.y < 355) && <g textAnchor="middle" className="@2xl:hidden">
            <text x="360" y="402" fill="white" fontWeight="600" fontSize="30">{shot.name}</text>
            <text x="360" y="437" fill={symbols[shot.outcome].color} fontWeight="500" fontSize="26">
              {shot.minute} · {point ? outcomeText(shot.outcome, locale) : t.missing}
            </text>
          </g>}
          {point && <g transform={'translate(' + point.x + ' ' + point.y + ')'}>
            <circle r="17" fill="#0b1330" stroke="#0b1330" strokeWidth="6" />
            <circle r="17" fill="none" stroke="white" strokeWidth="3" />
            <path d={'M0 0' + symbols[point.outcome].path} fill={symbols[point.outcome].color} transform="scale(1.25)" />
          </g>}
        </svg> : <p className="my-4 text-center text-sm text-slate-300">{t.none}</p>}
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-2 text-xs text-slate-300">
          <span>{t.mapped}: <strong className="text-white">{marks.length}/{visible.length}</strong></span>
          {nextMissing && <button type="button" onClick={() => step(nextMissing)} disabled={nextMissing === shot}
            className="min-h-11 cursor-pointer text-amber-200 underline-offset-4 enabled:hover:underline focus-visible:outline-2 disabled:cursor-default">
            {t.missing}: {missing.length}{nextMissing !== shot && ' →'}
          </button>}
        </div>
        {marks.length > 1 && <p className="text-xs text-slate-300">{t.tip}</p>}
      </div>
      <div className="min-w-0 border-t border-white/10 pt-3 @2xl:border-t-0 @2xl:border-l @2xl:pt-0 @2xl:pl-5">
        <div className="flex items-center justify-between gap-2 text-sm text-slate-300">
          <button type="button" className={button} aria-label={t.previous} disabled={visible.length === 1}
            onClick={() => step(visible[index - 1] ?? visible[visible.length - 1])}>←</button>
          <span>{t.shot} <strong className="text-white">{index + 1}</strong> / {visible.length}</span>
          <button type="button" className={button} aria-label={t.next} disabled={visible.length === 1}
            onClick={() => step(visible[index + 1] ?? visible[0])}>→</button>
        </div>
        {visible.length > 1 && <input type="range" aria-label={t.shot} min={1} max={visible.length} value={index + 1}
          aria-valuetext={[index + 1, shot.name, teamName(shot.opponent, locale), shot.minute].join(' · ')}
          className="block h-11 w-full cursor-pointer accent-teal-300"
          onChange={event => step(visible[event.currentTarget.valueAsNumber - 1])} />}
        <div className="mt-2"><ShotDetails shot={shot} locale={locale} mapped={!!point} /></div>
      </div>
    </div>
  </div>;
}
