'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { colors, plot } from './plot';
import { metricName, type Metric, type Observation } from '../../lib/expectedReport';
import { teamName } from '../../lib/footballNames';
import type { SiteLanguage } from '../../lib/siteLanguages';
import { gameDate, gameHref } from '../../localizedGames/matchText';
import { decimal } from '../labels';
import { text, observedName } from './labels';

const width = 800;
const height = 230;

export default function Curve({ points, locale, stat }: { points: Observation[]; locale: SiteLanguage; stat: Metric }) {
  const [index, setIndex] = useState(points.length - 1);
  const chart = useMemo(() => plot(points, width, height), [points]);
  const point = points[index];
  if (!point) return null;
  const t = text[locale];
  const x = chart.x(index);
  const name = observedName(stat, locale);
  const fixture = teamName(point.opponent, locale) + ' · ' + gameDate(point.date, locale, true);
  const value = name + ': ' + point.count + ' · ' + metricName[stat] + ': ' + decimal(point.sum, locale);

  const end = points[points.length - 1];
  const pct = (y: number) => y / height * 100 + '%';
  const select = (target: HTMLInputElement, clientX: number) => {
    const box = target.getBoundingClientRect();
    const fraction = (clientX - box.left) / box.width;
    setIndex(Math.max(0, Math.min(points.length - 1, Math.round(points.length * fraction) - 1)));
  };

  return (
    <div className="mt-3">
      <div className="rounded-lg border border-white/10 px-3 pt-7 pb-3 sm:px-5 sm:pt-8" style={{ backgroundColor: colors.ink }}>
        <div className="relative ml-6 mr-16 h-48 select-none sm:mr-20 sm:h-64">
          {chart.ticks.map(tick => <div aria-hidden="true" key={tick} style={{ top: pct(chart.y(tick)) }}
            className="absolute inset-x-0 border-t border-slate-500/30">
            <span className="absolute right-full mr-2 -translate-y-1/2 text-xs text-slate-300">{tick}</span>
          </div>)}
          <svg aria-hidden="true" className="absolute inset-0 h-full w-full overflow-visible" preserveAspectRatio="none" viewBox={`0 0 ${width} ${height}`}>
            <path d={chart.gap} fill="#96bfff" fillOpacity=".18" />
            <path d={chart.count} stroke={colors.actual} fill="none" strokeWidth="2.8" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
            <path d={chart.sum} stroke={colors.estimate} strokeWidth="2.3" strokeDasharray="6 5" strokeLinecap="round"
              strokeLinejoin="round" fill="none" vectorEffect="non-scaling-stroke"/>
            <line x1={x} x2={x} y1="0" y2={height} stroke="#cbd5e1" strokeDasharray="3 4" vectorEffect="non-scaling-stroke"/>
          </svg>
          {([
            ['estimate', colors.estimate, 'sum', decimal(end.sum, locale)],
            ['actual', colors.actual, 'count', String(end.count)],
          ] as const).map(([series, color, key, total]) => (
            <div key={series} aria-hidden="true" className="pointer-events-none absolute inset-0">
              <svg className="absolute left-full h-full w-4 overflow-visible sm:w-6" viewBox={`0 0 16 ${height}`} preserveAspectRatio="none">
                <line x1="0" x2="16" y1={chart.y(end[key])} y2={chart.offsets[series]} stroke={color} strokeWidth="1.5" />
              </svg>
              <span className="absolute left-full ml-5 -translate-y-1/2 text-xs font-semibold sm:ml-8 sm:text-sm"
                style={{ color, top: pct(chart.offsets[series]) }}>{total}</span>
              <span className={'absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 ' +
                (key === 'sum' ? 'size-4' : 'size-2.5')} style={{
                  top: pct(chart.y(point[key])), left: x / width * 100 + '%',
                  backgroundColor: key === 'sum' ? colors.ink : color, borderColor: key === 'sum' ? color : colors.ink,
                }} />
            </div>
          ))}
          <input type="range" min="1" max={points.length} value={index + 1}
            aria-label={t.match} aria-valuetext={fixture + ' · ' + value}
            onChange={event => setIndex(event.currentTarget.valueAsNumber - 1)}
            onPointerMove={event => {
              if (event.pointerType === 'mouse' && !event.buttons) select(event.currentTarget, event.clientX);
            }}
            className="peer absolute inset-0 h-full w-full cursor-crosshair opacity-0"/>
          <span className="pointer-events-none absolute -inset-1 rounded-sm peer-focus-visible:outline-2 peer-focus-visible:outline-indigo-200"/>
        </div>
        <div aria-hidden="true" className="relative mt-4 ml-6 mr-16 h-4 text-xs text-slate-300 sm:mr-20">
          {chart.matches.map(n => <span key={n} className="absolute -translate-x-1/2"
            style={{ left: n / points.length * 100 + '%' }}>{n}</span>)}
          <span className="absolute -right-16 sm:-right-20">{t.match}</span>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm">
        <Link href={gameHref(point.id, locale)} prefetch={false} className="flex flex-wrap items-center gap-x-2 py-1.5 font-medium text-indigo-200 hover:underline">
          <span className="text-xs text-slate-300">#{index + 1}</span>{fixture} →
        </Link>
        <span className="flex flex-wrap gap-x-4 gap-y-1">
          <span className="flex items-center gap-2 text-teal-200">
            <span aria-hidden="true" className="w-5 border-t-2" />{name}: <strong>{point.count}</strong>
          </span>
          <span className="flex items-center gap-2 text-amber-200">
            <span aria-hidden="true" className="w-5 border-t-2 border-dashed" />{metricName[stat]}: <strong>{decimal(point.sum, locale)}</strong>
          </span>
        </span>
      </div>
      <p className="mt-1 text-xs leading-5 text-slate-300">{t.guide}</p>
    </div>
  );
}
