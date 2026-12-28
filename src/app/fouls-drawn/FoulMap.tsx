'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import TeamCrest from '../components/TeamCrest';
import { teamName } from '../lib/footballNames';
import type { FoulMapData } from '../lib/foulMap';
import type { SiteLanguage } from '../lib/siteLanguages';
import { gameDate, gameHref } from '../localizedGames/matchText';
import PitchLines from '../pitch-maps/PitchLines';
import { nearest } from '../shot-map/geometry';
import { games } from './labels';
import { mapText } from './mapText';

const filters = ['all', 'right', 'defensive', 'attacking', 'penalty', 'left'] as const;
const color = { right: '#5eead4', defensive: '#8bc2ff', attacking: '#c4b5fd', penalty: '#fcd34d', left: '#fda4af' };
const button = 'grid size-11 cursor-pointer place-items-center rounded-full border border-white/15 text-slate-100 hover:bg-white/10 focus-visible:outline-2 disabled:cursor-default disabled:opacity-30';
const stripes = Array.from({ length: 5 }, (_, i) => <rect key={i} x={126 * i} width="63" height="408" fill="#45657c" opacity=".1" />);

type Props = { data: FoulMapData; locale: SiteLanguage };

export default function FoulMap({ data, locale }: Props) {
  const t = mapText[locale];
  const [zone, changeZone] = useState<typeof filters[number]>('all');
  const [selected, select] = useState<number>();
  const all = data.matches.flatMap(({ events, ...match }) => events.map(event => ({ ...event, match })));
  const fouls = zone === 'all' ? all : all.filter(foul => foul.zone === zone);
  const points = fouls.flatMap(({ position, zone }, index) => position
    ? [{ index, zone, x: position.x * 6.3, y: position.y * 4.08 }] : []);
  const i = selected ?? points.at(-1)?.index ?? fouls.length - 1;
  const foul = fouls[i];
  const point = points.find(p => p.index === i);
  const opponent = foul && teamName(foul.match.opponent, locale);
  const date = foul && gameDate(foul.match.date, locale, true);
  const source = foul && (foul.match.source.includes('espn.com/') ? 'ESPN' : 'LaLiga');
  return (
    <section id="foul-map" className="mb-5 scroll-mt-20 rounded-xl border border-white/10 bg-[#0b1330] p-4 tabular-nums sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-1">
        <h2 className="text-lg font-semibold tracking-tight">{t.title}</h2>
        <p className="text-xs text-slate-300">{t.plotted} <strong className="text-white">{points.length}/{fouls.length}</strong></p>
      </div>
      {foul ? <>
        <div className="my-3 flex flex-wrap gap-x-1 gap-y-0.5" role="group" aria-label={t.all}>
          {filters.map(key => {
            const count = key === 'all' ? all.length : all.filter(f => f.zone === key).length;
            return count ? <button type="button" key={key} aria-pressed={zone === key}
              onClick={() => { changeZone(key); select(undefined); }}
              className="flex min-h-10 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-slate-200 hover:bg-slate-800 focus-visible:outline-2 aria-pressed:bg-slate-700 aria-pressed:text-white sm:text-sm">
              {key !== 'all' && <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: color[key] }} />}
              {t[key]} <strong>{count}</strong>
            </button> : null;
          })}
        </div>
        <div className="grid items-center gap-4 md:grid-cols-[1fr_16rem] md:gap-6 lg:grid-cols-[1fr_17rem]">
          <div>
            <svg viewBox="-12 -12 654 432" className="block w-full cursor-crosshair touch-pan-y select-none" aria-hidden="true"
              onClick={event => {
                const rect = event.currentTarget.getBoundingClientRect();
                const scale = 654 / rect.width;
                const hit = nearest(points, { x: (event.clientX - rect.left) * scale - 12,
                  y: (event.clientY - rect.top) * scale - 12 }, 22 * scale);
                if (hit >= 0) select(points[hit].index);
              }}>
              <rect width="630" height="408" rx="6" fill="#102942" />
              {stripes}
              <PitchLines width={630} height={408} />
              {points.map(p => <circle key={p.index} cx={p.x} cy={p.y} r="5.5"
                stroke="#071529" strokeWidth="1.5" fill={color[p.zone]} fillOpacity=".85" />)}
              {point && <g transform={'translate(' + point.x + ' ' + point.y + ')'}>
                <circle r="12" fill="#0b1330" stroke="white" strokeWidth="2.5" />
                <circle r="6" fill={color[point.zone]} />
              </g>}
            </svg>
            <p className="flex items-center justify-center gap-2 text-xs text-slate-300">{t.attack} <ArrowRight size={15} aria-hidden /></p>
          </div>
          <div className="border-t border-white/10 pt-3 md:border-t-0 md:border-l md:pt-0 md:pl-5">
            <div className="flex items-center justify-between gap-2">
              <button type="button" disabled={!i} className={button} aria-label={t.prev} onClick={() => select(i - 1)}><ChevronLeft size={18} /></button>
              <p className="text-sm text-slate-300">{t.foul} <strong className="text-white">{i + 1}</strong> / {fouls.length}</p>
              <button type="button" disabled={i === fouls.length - 1} className={button} aria-label={t.next} onClick={() => select(i + 1)}><ChevronRight size={18} /></button>
            </div>
            {fouls.length > 1 && <input type="range" className="block h-10 w-full cursor-pointer accent-teal-300" min={1} max={fouls.length}
              value={i + 1} aria-label={t.foul} onChange={event => select(event.currentTarget.valueAsNumber - 1)}
              aria-valuetext={[i + 1, opponent, date, foul.minute, t[foul.zone]].join(' · ')} />}
            <div aria-live="polite" aria-atomic="true" className="mt-2">
              <Link prefetch={false} className="flex min-h-11 items-center gap-3 text-sky-100 hover:underline focus-visible:outline-2"
                href={gameHref(foul.match.id, locale)}>
                <TeamCrest team={foul.match.opponent} size={32} />
                <span className="font-semibold">{opponent} <ArrowUpRight size={15} className="inline" aria-hidden />
                  <span className="block text-xs font-normal text-slate-300">{date}</span>
                </span>
              </Link>
              <p className="my-3 flex flex-wrap items-baseline gap-x-3 text-sm">
                <strong className="text-3xl font-semibold tracking-tight">{foul.minute}</strong>
                <span style={{ color: color[foul.zone] }}>{t[foul.zone]}</span>
              </p>
              {!point && <p className="mb-3 text-xs text-amber-200">{t.unavailable}</p>}
              <p className="border-t border-white/10 pt-3 text-xs text-slate-300">{t.by} · <a className="text-sky-200 hover:underline" href={foul.match.source}>
                {source} <ArrowUpRight size={13} className="inline" aria-hidden /></a></p>
              <p className="mt-1 font-medium">{foul.player}</p>
            </div>
          </div>
        </div>
        <p className="mt-4 text-xs leading-relaxed text-slate-300">{t.note}</p>
      </> : <p className="my-5 text-sm text-slate-300">{t.empty}</p>}
      <p className="mt-2 text-xs leading-relaxed text-slate-300">{data.verified}/{data.games} {games(data.games, locale)} · {t.source}</p>
    </section>
  );
}
