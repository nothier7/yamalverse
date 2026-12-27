'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import TeamCrest from '../components/TeamCrest';
import { gameDate, gameHref } from '../localizedGames/matchText';
import { teamName, competitionName } from '../lib/footballNames';
import type { SiteLanguage } from '../lib/siteLanguages';
import type { Run, SpeedMetric } from '../lib/speed';
import labels, { measure } from './labels';

const colors = { standing: '#a5a9c0', walk: '#9cb6dc', jog: '#68def5', low: '#78e5b8', high: '#ffcf78', sprint: '#fb91a4' };
const order = ['standing', 'walk', 'jog', 'low', 'high', 'sprint'] as const;

function Activity({ run, locale }: { run: Run; locale: SiteLanguage }) {
  if (!run.bands) return null;
  const t = labels[locale];
  const groups = run.source === 'fifa' ? run.bands.map((value, i) => ({
    value, color: colors[order[i + 1]], label: ['0–7', '7–15', '15–20', '20–25', '25+'][i] + ' km/h',
  })) : order.flatMap(key => {
    const value = run.bands?.[key];
    return value == null ? [] : [{ label: t[key], value, color: colors[key] }];
  });
  return <div className="mt-4 border-t border-white/10 pt-4">
    <p className="mb-2 flex items-center justify-between gap-2 text-sm font-medium">
      {t.units}<span>{measure(run.distance, 'distance', locale)}</span>
    </p>
    <div aria-hidden className="flex h-2 overflow-hidden rounded-sm">
      {groups.map(g => <span key={g.label} style={{ flex: g.value, backgroundColor: g.color }} />)}
    </div>
    <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:grid-cols-3 lg:flex lg:flex-wrap lg:justify-between">
      {groups.map(g => <div key={g.label} className="flex items-center justify-between gap-1.5 lg:block">
        <dt className="text-slate-300"><span aria-hidden className="mr-1.5 inline-block size-2 rounded-full" style={{ backgroundColor: g.color }} />{g.label}</dt>
        <dd className="whitespace-nowrap font-medium lg:ml-3.5 lg:mt-1">{Math.round(g.value)} m</dd>
      </div>)}
    </dl>
  </div>;
}

export default function Trace({ games, metric, locale }: {
  games: Run[]; metric: SpeedMetric; locale: SiteLanguage;
}) {
  const t = labels[locale];
  const values = games.map(g => g[metric]);
  const max = Math.max(...values);
  const peak = values.indexOf(max);
  const [index, select] = useState(peak);
  const run = games[index];
  const name = teamName(run.opponent, locale);
  const unit = metric === 'speed' ? 'km/h' : metric === 'distance' ? 'km' : t.sprints;
  const floor = metric === 'speed' ? Math.floor(Math.min(...values)) - 1 : 0;
  const step = Math.max(1, Math.ceil((max - floor) / 4));
  const point = (i: number) => games.length > 1 ? i / (games.length - 1) * 100 : 50;
  const height = (value: number) => (1 - (value - floor) / (4 * step)) * 100;
  const path = values.map((value, i) => point(i) * 10 + ',' + height(value) * 2).join(' ');
  const button = 'grid size-10 shrink-0 cursor-pointer place-items-center rounded-md text-slate-200 hover:bg-white/10 disabled:opacity-30';
  return <>
    <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-2 text-xs text-slate-300">
      <span>{t.trend} · {unit}</span>
      <button type="button" onClick={() => select(peak)} className="cursor-pointer py-2 font-medium text-amber-200 hover:underline">
        {t.peak} · {measure(max, metric, locale)}
      </button>
    </div>
    <div className="relative mb-9 ml-8 mr-2 mt-2 h-40 sm:h-44 has-focus-visible:outline-2 has-focus-visible:outline-sky-300">
      {[0, 1, 2, 3, 4].map(i => <div key={i} className="absolute w-full border-t border-dashed border-white/15" style={{ bottom: i * 25 + '%' }}>
        <span className="absolute -left-8 -translate-y-1/2 text-xs text-slate-300">{floor + i * step}</span>
      </div>)}
      <svg className="absolute h-full w-full" viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden>
        <defs><linearGradient id="fill-trace" x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#60ccff" stopOpacity=".3" /><stop offset="1" stopColor="#60ccff" stopOpacity=".01" />
        </linearGradient></defs>
        {games.length > 1 && <>
          <polygon fill="url(#fill-trace)" points={'0,200 ' + path + ' 1000,200'} />
          <polyline fill="none" stroke="#7ddcff" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" points={path} />
        </>}
      </svg>
      {games.map((g, i) => <span key={g.id} aria-hidden style={{ left: point(i) + '%', top: height(values[i]) + '%' }}
        className={'absolute -translate-x-1/2 -translate-y-1/2 rounded-full ' + (values[i] === max ? 'size-3 bg-amber-200' :
          games.length > 20 ? 'size-1 bg-sky-200' : 'size-2.5 bg-sky-200 ring-2 ring-[#0d1736]')} />)}
      <div aria-hidden className="absolute h-full border-l border-white/60" style={{ left: point(index) + '%' }}>
        <span style={{ top: height(values[index]) + '%' }} className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#13284a] ring-4 ring-sky-200/20" />
      </div>
      {games.length > 1 && <input className="absolute inset-0 h-full w-full cursor-crosshair opacity-0 focus-visible:opacity-10"
        aria-label={t.chosen} aria-valuetext={name + ' · ' + gameDate(run.date, locale, true) + ' · ' + measure(run[metric], metric, locale)}
        type="range" min={0} max={games.length - 1} step={1} value={index}
        onChange={e => select(e.currentTarget.valueAsNumber)}
        onPointerMove={e => {
          if (e.pointerType !== 'mouse' || e.buttons) return;
          const box = e.currentTarget.getBoundingClientRect();
          select(Math.round(Math.max(0, Math.min(1, (e.clientX - box.left) / box.width)) * (games.length - 1)));
        }} />}
      <div className="absolute inset-x-0 -bottom-6 flex justify-between text-xs text-slate-300">
        <span>{gameDate(games[0].date, locale)} {games[0].date.slice(0,4)}</span>
        {games.length > 1 && <span>{gameDate(games[games.length-1].date, locale)} {games[games.length-1].date.slice(0,4)}</span>}
      </div>
    </div>
    <div className="-mx-2 flex items-center gap-1 sm:gap-3">
      <button type="button" className={button} disabled={index === 0} aria-label={t.match + ' −1'} onClick={() => select(index - 1)}>
        <ChevronLeft size={18} />
      </button>
      <TeamCrest team={run.opponent} size={32} />
      <div className="min-w-0 flex-1 pl-1">
        <Link prefetch={false} className="block truncate font-semibold text-white hover:underline" href={gameHref(run.id, locale)}>
          {name} ↗
        </Link>
        <div className="text-xs text-slate-300">{gameDate(run.date, locale)} {run.date.slice(0,4)} · {run.minutes ?? '–'}′
          <span className="max-sm:hidden"> · {competitionName(run.competition, locale)}</span>
        </div>
      </div>
      <div className="text-right text-sm sm:text-base">
        <strong className="text-sky-200">{measure(run[metric], metric, locale)}</strong>
        <a className="block text-xs text-slate-300 hover:underline" href={run.url}>{run.source.toUpperCase()} ↗</a>
      </div>
      <button type="button" className={button} disabled={index === games.length - 1} aria-label={t.match + ' +1'} onClick={() => select(index + 1)}>
        <ChevronRight size={18} />
      </button>
    </div>
    <Activity run={run} locale={locale} />
  </>;
}
