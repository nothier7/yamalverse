'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { teamName } from '../lib/footballNames';
import { qualityPlot, type QualityPoint } from '../lib/recipientQuality';
import { languageTag, type SiteLanguage } from '../lib/siteLanguages';
import { gameDate, gameHref } from '../localizedGames/matchText';
import { chanceLabels } from './labels';
import { metric } from './recipientFinishingLabels';
import { qualityLabels } from './recipientQualityLabels';

const button = 'min-h-11 px-2 text-xs font-medium text-teal-200 hover:underline enabled:cursor-pointer disabled:text-white disabled:no-underline';
const width = 1000, height = 240;

export default function QualityTimeline({ series, locale }: { series: QualityPoint[]; locale: SiteLanguage }) {
  const [index, setIndex] = useState(series.length - 1);
  const plot = useMemo(() => qualityPlot(series, width, height), [series]);
  const peak = useMemo(() => series.reduce((best, p, i) => p.xg >= series[best].xg ? i : best, 0), [series]);
  const t = qualityLabels[locale], c = chanceLabels[locale];
  const last = series.length - 1, point = series[index];
  if (!point) return null;
  const date = (value: string) => gameDate(value, locale, true);
  const span = point.games === 1 ? date(point.end) : date(point.start) + ' – ' + date(point.end);
  const left = 100 * plot.x(index) / width + '%';
  return <div>
    <div className="flex flex-wrap items-center justify-between gap-x-3">
      <h4 className="text-sm font-medium">{point.games === 1 ? t.individual : t.rolling}</h4>
      {last > 0 && <div className="flex">
        <button className={button} disabled={index === peak} onClick={() => setIndex(peak)}>{t.peak}</button>
        <button className={button} disabled={index === last} onClick={() => setIndex(last)}>{t.latest}</button>
      </div>}
    </div>
    <div className="mt-2 flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm">
      <span className="flex items-center gap-2 text-teal-200">
        <span className="w-5 border-t-[3px]" /> xG <strong>{metric(point.xg, locale)}</strong>
      </span>
      <span className="flex items-center gap-2 text-amber-200">
        <span className="w-5 border-t-2 border-dashed" />{c.goals} <strong>{point.goals}</strong>
      </span>
      <span className="text-slate-300">{t.shots}: <strong>{point.shots}</strong></span>
      <span className="text-slate-300">{t.perShot}: <strong>{point.perShot === null ? '—' : metric(point.perShot, locale)}</strong></span>
    </div>
    <div className="mt-6 mr-2 ml-9">
      <div className="relative h-40 sm:h-56" aria-hidden>
        {[0, plot.ceiling / 2, plot.ceiling].map(tick =>
          <div key={tick} style={{ top: 100 * plot.y(tick) / height + '%' }}
            className="absolute inset-x-0 border-t border-slate-600/60">
            <span className="absolute right-full mr-2 -translate-y-1/2 text-xs text-slate-300">{tick.toLocaleString(languageTag[locale])}</span>
          </div>)}
        <svg className={'absolute inset-0 size-full touch-pan-y' + (last ? ' cursor-crosshair' : '')} preserveAspectRatio="none"
          viewBox={'0 0 ' + width + ' ' + height} onPointerDown={event => {
            const bounds = event.currentTarget.getBoundingClientRect();
            setIndex(Math.round(last * Math.min(1, Math.max(0, (event.clientX - bounds.left) / bounds.width))));
          }}>
          {last > 0 ? <>
            <path d={plot.xg + 'V' + height + 'H0Z'} fill="#5eead4" fillOpacity=".10" />
            <path d={plot.goals} fill="none" stroke="#fde68a" strokeWidth="2" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />
            <path d={plot.xg} fill="none" stroke="#5eead4" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </> : <>
            <rect x="280" y={plot.y(point.xg)} width="170" height={height - plot.y(point.xg)} fill="#5eead4" />
            <rect x="560" y={plot.y(point.goals)} width="170" height={height - plot.y(point.goals)} fill="#fde68a" />
          </>}
        </svg>
        {last > 0 && <div className="pointer-events-none absolute inset-y-0 w-px bg-white/50" style={{ left }}>
          {(['goals', 'xg'] as const).map(key => <span key={key}
            style={{ top: 100 * plot.y(point[key]) / height + '%' }}
            className={'absolute -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-[#0b1330] ' +
              (key === 'xg' ? 'size-2 bg-teal-200' : 'size-3.5 bg-amber-200')} />)}
        </div>}
      </div>
      {last > 0 && <>
        <input type="range" min={0} max={last} value={index} aria-label={t.select} aria-valuetext={span}
          className="block h-11 w-full cursor-pointer accent-teal-300" onChange={event => setIndex(event.target.valueAsNumber)} />
        <div className="flex justify-between text-xs text-slate-300">
          <span>{date(series[0].end)}</span><span>{date(series[last].end)}</span>
        </div>
      </>}
    </div>
    <div aria-live="polite" aria-atomic="true" className="mt-4 flex flex-wrap items-center justify-between gap-x-3 border-t border-white/10 pt-1 text-xs">
      <span className="text-slate-300">{span}</span>
      <span className="sr-only">{'xG ' + metric(point.xg, locale) + ', ' + c.goals + ' ' + point.goals}</span>
      <Link prefetch={false} className="inline-flex min-h-11 items-center text-teal-200 hover:underline" href={gameHref(point.id, locale)}>
        {teamName(point.opponent, locale)} →
      </Link>
    </div>
  </div>;
}
