'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import TeamCrest from '../components/TeamCrest';
import { teamName } from '../lib/footballNames';
import type { FoulMapData } from '../lib/foulMap';
import {
  foulBreakdown, foulCardColors, foulCardFilters, foulColors, foulMapLocation, foulZones,
  type FoulCardFilter, type FoulZone,
} from '../lib/foulMapSelection';
import type { PressureFilters } from '../lib/pressure';
import type { SiteLanguage } from '../lib/siteLanguages';
import { gameDate, gameHref } from '../localizedGames/matchText';
import PitchLines from '../pitch-maps/PitchLines';
import { nearest } from '../shot-map/geometry';
import { games } from './labels';
import { mapText } from './mapText';
import { MapShare } from './MapShare';

const button = 'grid size-11 cursor-pointer place-items-center rounded-full border border-white/15 text-slate-100 hover:bg-white/10 focus-visible:outline-2 disabled:cursor-default disabled:opacity-30';
const option = 'flex min-h-10 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-slate-200 hover:bg-slate-800 focus-visible:outline-2 aria-pressed:bg-slate-700 aria-pressed:text-white sm:text-sm';
const stripes = Array.from({ length: 5 }, (_, i) => <rect key={i} x={126 * i} width="63" height="408" fill="#45657c" opacity=".1" />);

type Props = {
  data: FoulMapData; locale: SiteLanguage; filters: PressureFilters;
  initialZone: FoulZone; initialCard: FoulCardFilter; mapVersion: string;
};

function CardIcon({ kind }: { kind: Exclude<FoulCardFilter, 'all'> }) {
  return <span aria-hidden className="h-3.5 w-2.5 shrink-0 -rotate-6 rounded-[2px]"
    style={{ backgroundColor: foulCardColors[kind], border: kind === 'second-yellow' ? '2px solid ' + foulCardColors.yellow : undefined }} />;
}

function PitchCard({ kind }: { kind: Exclude<FoulCardFilter, 'all'> }) {
  const second = kind === 'second-yellow';
  return <rect x="-5.5" y="-8" width="11" height="16" rx="2" transform="rotate(-9)"
    stroke={second ? foulCardColors.yellow : '#071529'} strokeWidth={second ? 3 : 1.5} fill={foulCardColors[kind]} />;
}

const round = (n: number) => Math.round(n * 10) / 10;

export default function FoulMap({ data, locale, filters, initialZone, initialCard, mapVersion }: Props) {
  const t = mapText[locale];
  const [zone, changeZone] = useState(initialZone);
  const [card, changeCard] = useState(initialCard);
  const [selected, select] = useState<number>();
  function update(nextZone: FoulZone, nextCard: FoulCardFilter) {
    window.history.replaceState(null, '', foulMapLocation(window.location, nextZone, nextCard));
    changeZone(nextZone);
    changeCard(nextCard);
    select(undefined);
  }
  const { fouls, zones, cards } = useMemo(() => foulBreakdown(data, zone, card), [data, zone, card]);
  const points = useMemo(() => fouls.flatMap(({ position, zone, card }, index) => position
    ? [{ index, zone, kind: card?.kind, x: round(position.x * 6.3), y: round(position.y * 4.08) }] : []), [fouls]);
  const markers = useMemo(() => <>
    {points.map(p => !p.kind && <circle key={p.index} cx={p.x} cy={p.y} r="5.5"
      stroke="#071529" strokeWidth="1.5" fill={foulColors[p.zone]} fillOpacity=".85" />)}
    {points.map(p => p.kind && <g key={p.index} transform={'translate(' + p.x + ' ' + p.y + ')'}>
      <PitchCard kind={p.kind} />
    </g>)}
  </>, [points]);
  const i = selected ?? points.at(-1)?.index ?? fouls.length - 1;
  const foul = fouls[i];
  const point = points.find(p => p.index === i);
  const booking = foul?.card;
  const opponent = foul && teamName(foul.match.opponent, locale);
  const date = foul && gameDate(foul.match.date, locale, true);
  return (
    <section id="foul-map" className="mb-5 scroll-mt-20 rounded-xl border border-white/10 bg-[#0b1330] p-4 tabular-nums sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-1">
        <h2 className="text-lg font-semibold tracking-tight">{t.title}</h2>
        <p className="text-xs text-slate-300">{t.plotted} <strong className="text-white">{points.length}/{fouls.length}</strong></p>
      </div>
      {data.matches.length > 0 && <>
        <div className="my-3 flex flex-wrap gap-x-1 gap-y-0.5" role="group" aria-label={t.all}>
          {foulZones.map(key => {
            const count = zones[key];
            return count || key === 'all' || zone === key ? <button type="button" key={key} aria-pressed={zone === key}
              onClick={() => update(key, card)} className={option}>
              {key !== 'all' && <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: foulColors[key] }} />}
              {t[key]} <strong>{count}</strong>
            </button> : null;
          })}
        </div>
        <div className="mb-3 flex flex-wrap items-center gap-x-1 gap-y-0.5 border-t border-white/10 pt-2" role="group" aria-label={t.cards}>
          <span className="w-full py-1 pr-2 text-xs font-medium text-slate-300 sm:w-auto">{t.cards}</span>
          {foulCardFilters.map(key => {
            const count = cards[key];
            return count || key === 'all' || card === key ? <button type="button" key={key} aria-pressed={card === key}
              onClick={() => update(zone, key)} className={option}>
              {key !== 'all' && <CardIcon kind={key} />}
              {key === 'all' ? t.allFouls : t[key]} <strong>{count}</strong>
            </button> : null;
          })}
        </div>
      </>}
      {foul ? <>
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
              {markers}
              {point && <g transform={'translate(' + point.x + ' ' + point.y + ')'}>
                <circle r="12" fill="#0b1330" stroke="white" strokeWidth="2.5" />
                {point.kind ? <PitchCard kind={point.kind} /> : <circle r="6" fill={foulColors[point.zone]} />}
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
              aria-valuetext={[i + 1, opponent, date, foul.minute, t[foul.zone], booking && t[booking.kind]].filter(Boolean).join(' · ')} />}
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
                <span style={{ color: foulColors[foul.zone] }}>{t[foul.zone]}</span>
              </p>
              {!point && <p className="mb-3 text-xs text-amber-200">{t.unavailable}</p>}
              <p className="flex flex-wrap items-center gap-x-2 border-t border-white/10 pt-3 text-xs text-slate-300">
                {t.by} · {foul.match.sources.map(({ name, url }) =>
                  <a key={url} className="inline-flex min-h-6 items-center gap-1 text-sky-200 hover:underline" href={url}>
                    {name} <ArrowUpRight size={13} aria-hidden />
                  </a>)}
              </p>
              {foul.uefaPlayer ? <div className="mt-1 text-sm">
                <p>ESPN · {foul.player}</p>
                <p>UEFA · {foul.uefaPlayer}</p>
                <p className="mt-1 text-xs text-amber-200">{t.disputed}</p>
              </div> : <p className="mt-1 font-medium">{foul.player}</p>}
              {booking && <div className="mt-3 text-xs leading-relaxed text-slate-300">
                <p className="flex items-center gap-2 text-sm font-semibold text-white">
                  <CardIcon kind={booking.kind} /> {t[booking.kind]} · {booking.minute}
                </p>
                <p className="mt-1">
                  {booking.kind === 'red' && booking.upgrade && <>{t.upgrade} · </>}
                  {booking.reason === 'foul' ? t.foulReason : booking.reason === 'violent conduct' ? t.violent : t.unstated}
                </p>
                {booking.kind !== 'yellow' && <a className="inline-flex min-h-8 items-center gap-1 text-sky-200 hover:underline focus-visible:outline-2"
                  href={booking.report}>{t.report} <ArrowUpRight size={13} aria-hidden /></a>}
              </div>}
            </div>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
          <p className="min-w-0 flex-[1_1_24rem] text-xs leading-relaxed text-slate-300">{points.length ? t.note : t.unavailable + '.'} {t.cardNote}</p>
          <MapShare locale={locale} filters={filters} zone={zone} card={card} mapVersion={mapVersion} />
        </div>
      </> : <p className="my-5 text-sm text-slate-300">{t.empty}</p>}
      <p className="mt-2 text-xs leading-relaxed text-slate-300">{data.verified}/{data.games} {games(data.games, locale)} · {t.source}</p>
    </section>
  );
}
