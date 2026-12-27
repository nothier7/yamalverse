'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { teamName } from '../lib/footballNames';
import type { SiteLanguage } from '../lib/siteLanguages';
import { gameDate, gameHref } from '../localizedGames/matchText';
import { decimal, labels } from '../shooting/labels';
import { copy, describe } from './labels';
import { colors, plot, type Trend } from './plot';

const width = 920;
const height = 250;

export default function Rolling({ points, locale }: { points: Trend; locale: SiteLanguage }) {
  const [selected, setSelected] = useState(points.length - 1);
  const graph = useMemo(() => plot(points, width, height), [points]);
  const p = points[selected];
  if (!p) return null;
  const x = graph.x(selected);
  const tag = (date: string) => gameDate(date, locale) + ' ' + date.slice(0,4);
  const range = (p.start === p.end ? '' : tag(p.start) + ' – ') + tag(p.end);
  const opponent = teamName(p.opponent, locale);

  return <>
    <div className="relative mt-6 mb-9 ml-6 h-44 touch-pan-y select-none focus-within:ring-2 focus-within:ring-sky-200 sm:h-64">
      {graph.ticks.map(n => <span key={n} aria-hidden className="absolute inset-x-0 border-t border-slate-400/20"
        style={{ top: graph.y(n) * 100 / height + '%' }}>
        <span className="absolute right-full mr-2 -translate-y-1/2 text-xs text-slate-300">{n}</span>
      </span>)}
      <svg aria-hidden viewBox={'0 0 ' + width + ' ' + height} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
        <path d={graph.bars} fill={colors.goals} fillOpacity=".34" />
        {(['xg','xgot'] as const).map(key => <path key={key} d={graph[key]} fill="none" stroke={colors[key]}
          strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" strokeDasharray={key === 'xg' ? '6 5' : undefined}
          vectorEffect="non-scaling-stroke" />)}
      </svg>
      <div aria-hidden className="absolute inset-y-0 w-px bg-slate-100/50" style={{ left: x * 100 / width + '%' }}>
        {(['xg','xgot'] as const).map(key => <span key={key} className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-slate-900"
          style={{ top: graph.y(p[key]) * 100 / height + '%', background: colors[key] }}/>)}
      </div>
      <input type="range" className="absolute inset-0 size-full cursor-crosshair appearance-none bg-transparent opacity-0"
        min="0" max={points.length - 1} value={selected}
        aria-label={copy[locale].end} aria-valuetext={range + ' · ' + opponent + ' · ' + describe(p, locale)}
        onChange={e => setSelected(e.currentTarget.valueAsNumber)}
        onPointerMove={e => {
          if (e.pointerType !== 'mouse' || e.buttons) return;
          const bounds = e.currentTarget.getBoundingClientRect();
          setSelected(Math.min(points.length - 1, Math.max(0, Math.floor((e.clientX - bounds.left) / bounds.width * points.length))));
        }} />
      <span className="absolute inset-x-0 top-full mt-2 flex justify-between text-xs text-slate-300">
        <span>{tag(points[0].end)}</span>{points.length > 1 && <span>{tag(points[points.length - 1].end)}</span>}
      </span>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-white/10 pt-3 text-sm">
      <Link href={gameHref(p.id,locale)} prefetch={false} className="font-medium text-sky-200 hover:underline">
        {copy[locale].end}: {opponent} ↗
        <span className="block text-xs text-slate-300">{range}</span>
      </Link>
      <span className="flex flex-wrap gap-x-3 font-semibold sm:gap-x-5">
        <span style={{color:colors.goals}}>{labels[locale].goals} {p.goals}</span>
        <span style={{color:colors.xg}}>xG {decimal(p.xg,locale)}</span>
        <span style={{color:colors.xgot}}>xGOT {decimal(p.xgot,locale)}</span>
      </span>
    </div>
  </>;
}
