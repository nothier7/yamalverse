'use client';

import Link from 'next/link';
import { useState } from 'react';
import { dateEs, teamEs, type Locale } from '../lib/locale';
import { formatMatchDate } from '../lib/matchSummary';
import { linePath, plot, windowSize, type Efficiency, type WindowPoint } from '../lib/shooting';
import { percent, shotLine } from './labels';

export default function Trend({ points, stat, locale }: {
  points: WindowPoint[]; stat: Efficiency; locale: Locale;
}) {
  const [index, setIndex] = useState(points.length - 1);
  const es = locale === 'es';
  if (!points.length) return <p className="mt-3 text-sm text-slate-300">{es
    ? 'Se necesitan diez partidos para mostrar la evolución. Amplía los filtros.'
    : 'The trend needs at least ten appearances. Try a wider selection.'}</p>;
  const chart = plot(points);
  const current = points[index];
  const marker = chart.coordinates[index];
  const date = (iso: string) => es ? dateEs(iso, 'full') : formatMatchDate(iso, 'full');
  const period = date(current.from) + ' – ' + date(current.to);
  const rate = percent(current.rate, locale);
  const value = current.games < windowSize ? (es ? 'Datos incompletos' : 'Incomplete data')
    : !current.shots ? (es ? 'Sin remates' : 'No shots')
    : shotLine(locale, stat, current);
  const color = stat === 'conversion' ? '#5eead4' : '#a5b4fc';
  return (
    <div className="mt-3 tabular-nums">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-medium text-white">{period}</p>
          <Link href={(es ? '/es/partidos/' : '/matches/') + current.id}
            className="text-xs text-indigo-200 hover:underline focus-visible:outline-2">
            {es ? 'Hasta el partido contra ' : 'Ending against '}{es ? teamEs(current.opponent) : current.opponent ?? '–'} ↗
          </Link>
        </div>
        <div className="flex items-baseline gap-2">
          <strong className="text-2xl font-semibold" style={{ color }}>{rate}</strong>
          <span className="text-xs text-slate-200">{value}</span>
        </div>
      </div>
      <div className="relative my-5 ml-11 mr-2 h-36 sm:h-48">
        <div aria-hidden className="absolute inset-0">
          {[0, 0.5, 1].map(v => <div key={v} style={{ bottom: v * 100 + '%' }}
            className="absolute w-full border-t border-white/15">
            <span className="absolute right-full mr-2 -translate-y-1/2 text-xs text-slate-300">{chart.top * v}%</span>
          </div>)}
          <svg viewBox="0 0 800 190" className="absolute inset-0 h-full w-full overflow-visible" preserveAspectRatio="none">
            <path d={linePath(chart, 800, 190)} fill="none" stroke={color} vectorEffect="non-scaling-stroke"
              strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
          </svg>
          {chart.coordinates.map(({ x, y }, i, all) => y !== null && all[i - 1]?.y == null && all[i + 1]?.y == null
            ? <span key={i} className="absolute size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{ left: x * 100 + '%', top: y * 100 + '%', background: color }} /> : null)}
          <span style={{ left: marker.x * 100 + '%' }} className="absolute inset-y-0 border-l border-dashed border-slate-300/70" />
          {marker.y !== null && <span className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-slate-900"
            style={{ background: color, left: marker.x * 100 + '%', top: marker.y * 100 + '%' }} />}
        </div>
        {points.length > 1 && <input type="range" min={0} max={points.length - 1} value={index}
          onChange={e => setIndex(e.currentTarget.valueAsNumber)}
          aria-label={es ? 'Elegir diez partidos consecutivos' : 'Choose ten consecutive appearances'}
          aria-valuetext={[period, rate, value].join(', ')}
          className="peer absolute -inset-2 h-[calc(100%+1rem)] w-[calc(100%+1rem)] cursor-ew-resize opacity-0" />}
        <div className="pointer-events-none absolute -inset-2 rounded-lg peer-focus-visible:outline-2 peer-focus-visible:outline-indigo-300" />
      </div>
      <div className="flex flex-wrap justify-between gap-1 text-xs text-slate-300">
        <span>{date(points[0].to)}</span>
        {points.length > 1 && <>
          <span className="hidden sm:inline">{es ? 'Arrastra o usa las flechas para explorar' : 'Drag or use the arrow keys to explore'}</span>
          <span>{date(points[points.length - 1].to)}</span>
        </>}
      </div>
      {points.length > 1 && <p className="mt-2 text-xs text-slate-300 sm:hidden">{es
        ? 'Arrastra el gráfico para recorrer los partidos.' : 'Drag across the chart to explore the matches.'}</p>}
    </div>
  );
}
