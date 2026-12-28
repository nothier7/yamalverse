'use client';

import Link from 'next/link';
import { filterLink } from './filterLink';
import { useState, type KeyboardEvent, type MouseEvent } from 'react';
import type { FinishingRow } from '../lib/recipientFinishing';
import { scatterAxes, scatterCaptions } from '../lib/recipientScatter';
import { languageTag, type SiteLanguage } from '../lib/siteLanguages';
import { chanceLabels } from './labels';
import { finishingLabels, metric } from './recipientFinishingLabels';
import { scatterLabels } from './scatterLabels';

type Props = { locale: SiteLanguage; model: string; pinned: string; rows: (FinishingRow & { href: string })[] };
const tone = (n: number) => n < 0 ? 'text-rose-300' : n > 0 ? 'text-teal-300' : 'text-white';
const percent = (fraction: number) => (100 * fraction).toFixed(3) + '%';
const stepButton = 'grid size-11 shrink-0 cursor-pointer place-items-center rounded-lg border border-white/15 hover:bg-white/10';

export default function ScatterPlot({ locale, model, pinned, rows }: Props) {
  const [active, setActive] = useState(() => Math.max(0, rows.findIndex(r => r.slug === pinned)));
  const focus = rows[active];
  const { points, xTicks, yTicks, zero } = scatterAxes(rows);
  const labels = scatterCaptions(rows, active, 458, 280, 12);
  const t = scatterLabels[locale], f = finishingLabels[locale], c = chanceLabels[locale];
  const delta = c.goals + ' − xG';
  const detail = [focus.name, f.shots + ': ' + focus.shots, c.goals + ': ' + focus.goals,
    'xG: ' + metric(focus.xg, locale), delta + ': ' + metric(focus.difference, locale, true)].join(' · ');

  function keydown(event: KeyboardEvent) {
    const key = event.key;
    if (key === 'Home') setActive(0);
    else if (key === 'End') setActive(rows.length - 1);
    else if (key === 'ArrowRight' || key === 'ArrowUp') setActive(Math.min(rows.length - 1, active + 1));
    else if (key === 'ArrowLeft' || key === 'ArrowDown') setActive(Math.max(0, active - 1));
    else return;
    event.preventDefault();
  }

  function pick(event: MouseEvent<HTMLDivElement>, hover: boolean) {
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    let distance = hover ? 18 : Infinity;
    let next = active;
    for (const [i, point] of points.entries()) {
      const d = Math.hypot(event.clientX - left - point.x * width, event.clientY - top - point.y * height);
      if (d < distance) {
        distance = d;
        next = i;
      }
    }
    if (next !== active) setActive(next);
  }

  return <div className="mt-2 grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
    <div className="min-w-0">
      <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-xs text-slate-300">
        <span>{delta} ↑</span>
        <div className="flex flex-wrap gap-x-3">
          <span className="text-teal-300">+ {f.over}</span>
          <span className="text-rose-300">− {f.under}</span>
        </div>
      </div>
      <div role="slider" tabIndex={0} aria-label={model + ' · ' + t.ranking} aria-valuemin={1}
        aria-valuemax={rows.length} aria-valuenow={active + 1} aria-valuetext={detail}
        onKeyDown={keydown} onClick={e => pick(e, false)} onPointerMove={e => {
          if (e.pointerType === 'mouse') pick(e, true);
        }}
        className="relative mt-4 mr-3 mb-8 ml-9 h-[16rem] cursor-crosshair select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-200 sm:h-[18rem]">
        <div aria-hidden className="absolute inset-0 bg-rose-400/[0.045]">
          <div className="bg-teal-400/5" style={{ height: percent(zero) }} />
        </div>
        {xTicks.map(tick => <div key={tick.value} aria-hidden style={{ left: percent(tick.x) }}
          className="absolute inset-y-0 w-px bg-white/10">
          <span className="absolute top-full mt-1.5 -translate-x-1/2 text-xs text-slate-300">{tick.value}</span>
        </div>)}
        {yTicks.map(tick => <div key={tick.value} aria-hidden style={{ top: percent(tick.y) }}
          className={'absolute inset-x-0 h-px ' + (tick.value === 0 ? 'bg-slate-400' : 'bg-white/15')}>
          <span className="absolute right-full mr-2 -translate-y-1/2 text-xs text-slate-300">
            {tick.value.toLocaleString(languageTag[locale], { signDisplay: 'exceptZero' })}
          </span>
        </div>)}
        {points.map(({ x, y }, i) => <span key={rows[i].player} aria-hidden
          style={{ left: percent(x), top: percent(y) }}
          className={'absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 ' +
            tone(rows[i].difference) + (rows[i].smallSample ? ' bg-[#0b1330]' : ' bg-current') +
            (i === active ? ' z-10 ring-2 ring-white ring-offset-2 ring-offset-[#0b1330]' : ' shadow-[0_0_0_1px_#0b1330]')} />)}
        {labels.map(label => <span key={label.index} aria-hidden
          className={'absolute hidden -translate-1/2 bg-[#0b1330]/85 px-0.5 text-xs whitespace-nowrap sm:block ' +
            (label.index === active ? 'font-semibold text-white' : 'text-slate-300')}
          style={{ left: percent(label.x), top: percent(label.y) }}>{label.label}</span>)}
      </div>
      <div className="flex items-baseline justify-between gap-2 text-xs text-slate-300">
        <span>{t.explore}</span><span className="shrink-0">{f.shots} →</span>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/15 pt-3">
        <span className="font-semibold wrap-anywhere">{focus.name}</span>
        {rows.length > 1 && <div className="flex items-center gap-2">
          <button type="button" className={stepButton} aria-label={t.previous}
            onClick={() => setActive((active - 1 + rows.length) % rows.length)}>←</button>
          <button type="button" className={stepButton} aria-label={t.next}
            onClick={() => setActive((active + 1) % rows.length)}>→</button>
        </div>}
      </div>
      <dl className="mt-1 flex flex-wrap justify-between gap-x-2 gap-y-1" aria-live="polite" aria-label={focus.name}>
        {[[f.shots, focus.shots], [c.goals, focus.goals], ['xG', metric(focus.xg, locale)],
          [delta, metric(focus.difference, locale, true)]].map(([name, value]) => <div key={name}>
          <dt className="text-xs text-slate-300">{name}</dt>
          <dd className={'text-lg font-semibold ' + (name === delta ? tone(focus.difference) : '')}>{value}</dd>
        </div>)}
      </dl>
      <Link prefetch={false} scroll={false} {...filterLink(focus.href)} className="inline-block py-3 font-medium text-teal-200 hover:underline">
        {focus.slug === pinned ? f.clear : t.pin} →
      </Link>
      {focus.smallSample && <p className="text-xs text-amber-200">{f.small}</p>}
    </div>
    <div className="max-h-[31rem] min-w-0 overflow-auto overscroll-contain">
      <table className="w-full table-fixed text-right text-xs sm:text-sm">
        <caption className="sr-only">{model} · {t.ranking}</caption>
        <thead className="sticky top-0 z-10 bg-[#0b1330] text-xs text-slate-300">
          <tr className="[&>th]:h-10 [&>th]:font-normal">
            <th scope="col" className="w-[35%] pl-1 text-left">{c.player}</th>
            <th scope="col" className="w-[17%]">{f.shots}</th>
            <th scope="col" className="w-[14%]">{c.goals}</th>
            <th scope="col" className="w-[17%]">xG</th>
            <th scope="col" aria-sort="descending" className="pr-1">
              <span aria-hidden>Δ ↓</span><span className="sr-only">{delta}</span>
            </th>
          </tr>
        </thead>
        <tbody>{rows.map((row, i) => <tr key={row.player} data-active={active === i}
          className="relative border-b border-white/10 hover:bg-white/5 focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-teal-200 data-[active=true]:bg-teal-300/10">
          <th scope="row" className="pl-1 text-left font-medium wrap-anywhere">
            <Link {...filterLink(row.href)} scroll={false} prefetch={false} onFocus={() => setActive(i)}
              onPointerEnter={e => { if (e.pointerType === 'mouse') setActive(i); }}
              aria-current={row.slug === pinned ? 'true' : undefined}
              className="flex min-h-11 items-center py-1 after:absolute after:inset-0 focus-visible:outline-none aria-current:text-teal-200 aria-current:underline">
              <span className="sr-only">{row.slug === pinned ? f.clear : f.highlight}: </span>{row.name}
            </Link>
          </th>
          <td>{row.shots}</td><td>{row.goals}</td><td>{metric(row.xg, locale)}</td>
          <td className={'pr-1 font-semibold ' + tone(row.difference)}>{metric(row.difference, locale, true)}</td>
        </tr>)}</tbody>
      </table>
    </div>
  </div>;
}
