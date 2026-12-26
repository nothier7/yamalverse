'use client';

import Link from 'next/link';
import { useState } from 'react';
import { comparisonPlot, metricName, type Metric, type Observation } from '../../lib/expectedReport';
import { teamName } from '../../lib/footballNames';
import type { SiteLanguage } from '../../lib/siteLanguages';
import { gameDate, gameHref } from '../../localizedGames/matchText';
import { decimal } from '../labels';
import { text, observedName } from './labels';

const width = 800;
const height = 230;

export default function Curve({ points, locale, stat }: { points: Observation[]; locale: SiteLanguage; stat: Metric }) {
  const [index, setIndex] = useState(points.length - 1);
  const point = points[index];
  if (!point) return null;
  const t = text[locale];
  const chart = comparisonPlot(points, width, height);
  const x = chart.x(index);
  const name = observedName(stat, locale);
  const fixture = teamName(point.opponent, locale) + ' · ' + gameDate(point.date, locale, true);
  const value = name + ': ' + point.count + ' · ' + metricName[stat] + ': ' + decimal(point.sum, locale);

  return (
    <div className="mt-4">
      <div className="relative my-5 ml-7 mr-1 h-48 select-none sm:h-64">
        {chart.ticks.map(tick => <div aria-hidden="true" key={tick} style={{ top: chart.y(tick) / height * 100 + '%' }}
          className="absolute inset-x-0 border-t border-white/10">
          <span className="absolute right-full mr-2 -translate-y-1/2 text-xs text-slate-400">{tick}</span>
        </div>)}
        <svg aria-hidden="true" className="absolute inset-0 h-full w-full overflow-visible" preserveAspectRatio="none" viewBox="0 0 800 230">
          <path d={chart.sum} stroke="#fcd586" fill="none" strokeWidth="2.5" strokeDasharray="6 4" vectorEffect="non-scaling-stroke"/>
          <path d={chart.count} stroke="#5eead4" fill="none" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
          <line x1={x} x2={x} y1="0" y2={height} stroke="#cbd5e1" strokeOpacity=".65" vectorEffect="non-scaling-stroke"/>
        </svg>
        {(['sum', 'count'] as const).map(key =>
          <span key={key} className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-slate-900"
            style={{ top: chart.y(point[key]) / height * 100 + '%', left: x / width * 100 + '%',
              background: key === 'sum' ? '#fcd586' : '#5eead4' }} />)}
        <input type="range" min="1" max={points.length} value={index + 1}
          aria-label={t.match} aria-valuetext={fixture + ' · ' + value}
          onChange={event => setIndex(event.currentTarget.valueAsNumber - 1)}
          onPointerMove={event => {
            if (event.pointerType !== 'mouse' || event.buttons) return;
            const box = event.currentTarget.getBoundingClientRect();
            const fraction = (event.clientX - box.left) / box.width;
            setIndex(Math.max(0, Math.min(points.length - 1, Math.round(points.length * fraction) - 1)));
          }}
          className="peer absolute inset-0 h-full w-full cursor-crosshair opacity-0"/>
        <span className="pointer-events-none absolute -inset-1 rounded-sm peer-focus-visible:outline-2 peer-focus-visible:outline-indigo-200"/>
      </div>
      <div className="ml-7 flex justify-between gap-2 text-xs text-slate-300">
        <span>{gameDate(points[0].date, locale, true)}</span>
        {points.length > 1 && <span className="text-right">{gameDate(points[points.length - 1].date, locale, true)}</span>}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-white/10 pt-3 text-sm">
        <Link href={gameHref(point.id, locale)} prefetch={false} className="py-1 font-medium text-indigo-200 hover:underline">{fixture} →</Link>
        <span className="flex flex-wrap gap-x-3">
          <span className="text-teal-200">{name}: {point.count}</span>
          <span className="text-amber-200">{metricName[stat]}: {decimal(point.sum, locale)}</span>
        </span>
      </div>
      <p className="mt-1 text-xs leading-5 text-slate-300">{t.guide}</p>
    </div>
  );
}
