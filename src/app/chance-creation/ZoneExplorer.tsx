'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { ZoneReport } from '../lib/chanceZones';
import { teamName } from '../lib/footballNames';
import type { RecipientShot } from '../lib/recipientShots';
import { languageTag, type SiteLanguage } from '../lib/siteLanguages';
import { gameDate, gameHref } from '../localizedGames/matchText';
import { chanceLabels } from './labels';
import { recipientMapLabels } from './recipientMapLabels';
import { heat, pitchHeight, ZonePitch } from './ZonePitch';
import { zoneLabels } from './zoneLabels';

type Event = Pick<RecipientShot, 'key' | 'match' | 'date' | 'opponent' | 'name' | 'minute' | 'model' | 'modelUrl' | 'outcome'>;
type Selection = { layer: 'delivery' | 'reception' | 'shots'; index: number };

function initial(zones: ZoneReport): Selection {
  const layer = zones.origins ? 'delivery' : zones.receipts ? 'reception' : 'shots';
  const counts = layer === 'shots' ? zones.cells.map(c => c.keys.length) : zones[layer].map(g => g.events.length);
  return { layer, index: counts.indexOf(Math.max(...counts)) };
}

const target = 'cursor-pointer aria-pressed:outline-2 aria-pressed:-outline-offset-4 aria-pressed:outline-white hover:brightness-110 focus-visible:z-10 focus-visible:outline-3 focus-visible:outline-white disabled:cursor-default';

export default function ZoneExplorer({ zones, events, locale }: {
  zones: ZoneReport; events: Event[]; locale: SiteLanguage;
}) {
  const t = zoneLabels[locale], stats = chanceLabels[locale];
  const [selection, select] = useState(() => initial(zones));
  const [limit, setLimit] = useState(5);
  const { layer, index } = selection;
  const peak = Math.max(...zones.cells.map(c => c.keys.length));
  const rows = zones.rows * 87.5;
  const shots = new Map(events.map(event => [event.key, event]));
  const number = new Intl.NumberFormat(languageTag[locale]);
  function cellName(i: number) {
    const start = Math.floor(i / 5) * 8.75;
    return t.columns[i % 5] + ' · ' + t.goalLine + ': ' + number.format(start) + '–' + number.format(start + 8.75) + ' m';
  }
  function choose(next: Selection) {
    select(next);
    setLimit(5);
  }
  const selected = layer === 'shots' ? cellName(index) : t[layer] + ' · ' + t[zones[layer][index].lane];
  const evidence = layer === 'shots' ? zones.cells[index].keys.map(key => {
    const shot = shots.get(key);
    return { key, source: shot?.model, url: shot?.modelUrl };
  }) : zones[layer][index].events;
  return <div className="mt-5 border-t border-white/15 pt-4">
    <p className="mb-4 text-sm text-slate-200">{t.tip}</p>
    <div className="grid gap-6 lg:grid-cols-[2fr_3fr]">
      <section className="space-y-4">
        <h3 className="flex justify-between gap-2 text-lg font-semibold">
          <span>{t.assists}</span><span className="self-center text-xs font-medium text-slate-300">{t.reports}</span>
        </h3>
        {(['delivery', 'reception'] as const).map(part => {
          const count = part === 'delivery' ? zones.origins : zones.receipts;
          return <div key={part}>
            <h4 className="flex justify-between gap-2 text-sm font-medium">
              <span>{t[part]}</span>
              <span className="text-amber-200">{zones.goals ? count + ' / ' + zones.goals : '—'}</span>
            </h4>
            <div className="mt-2 grid grid-cols-3 gap-1">
              {zones[part].map(({ lane, events }, i) =>
                <button key={lane} type="button" className={target + ' flex min-h-18 flex-col items-center justify-center text-xs sm:text-sm'}
                  disabled={!events.length} style={heat(events.length, count)}
                  aria-pressed={layer === part && index === i} aria-label={[t[part], t[lane], events.length || '—'].join(' · ')}
                  onClick={() => choose({ layer: part, index: i })}>
                  <span>{t[lane]}</span><strong className="text-2xl font-semibold">{events.length || '—'}</strong>
                </button>)}
            </div>
          </div>;
        })}
        <p className="text-xs leading-relaxed text-slate-300">{zones.origins || zones.receipts ? t.method : t.noLanes}</p>
      </section>
      <section>
        <h3 className="flex flex-wrap items-center justify-between gap-2 text-lg font-semibold">
          <span>{t.shots}</span><span className="text-sm text-teal-200">{zones.mapped} / {events.length}</span>
        </h3>
        {zones.mapped ? <div className="relative my-3">
          <ZonePitch zones={zones} />
          <div className="absolute bottom-0 grid grid-cols-5" style={{
            left: 20 / 720 * 100 + '%', width: 680 / 720 * 100 + '%', height: rows / pitchHeight(zones.rows) * 100 + '%',
            gridTemplateRows: 'repeat(' + zones.rows + ',1fr)',
          }}>
            {zones.cells.map(({ keys, goals }, i) => keys.length ?
              <button type="button" key={i} style={{ color: heat(keys.length, peak, true).color }}
                className={target + ' text-base font-bold hover:bg-white/10 sm:text-2xl'}
                aria-label={[cellName(i), t.shots + ': ' + keys.length, stats.goals + ': ' + goals].join(' · ')}
                aria-pressed={layer === 'shots' && index === i} onClick={() => choose({ layer: 'shots', index: i })}>
                {keys.length}
              </button> : <span key={i} />)}
          </div>
        </div> : <p className="mt-4 text-sm text-slate-300">{recipientMapLabels[locale].none}</p>}
        <p className="flex flex-wrap justify-between gap-2 text-xs text-slate-300">
          <span>{stats.matches}: {zones.matches}</span>
          {zones.approximate > 0 && <span>{t.estimate}: {zones.approximate} · 365Scores</span>}
        </p>
      </section>
    </div>
    {evidence.length > 0 && <section className="mt-6 border-t border-white/15 pt-4">
      <div aria-live="polite" className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-base font-semibold">{selected}</h3>
        <p className="text-sm text-slate-300">
          {layer === 'shots' ? t.shots + ': ' + evidence.length + ' · ' + stats.goals + ': ' + zones.cells[index].goals
            : t.assists + ': ' + evidence.length}
        </p>
      </div>
      <ul className="mt-2 divide-y divide-white/10">
        {evidence.slice(0, limit).map(({ key, source, url }) => {
          const shot = shots.get(key);
          if (!shot) return null;
          return <li key={key} className="flex flex-wrap items-center justify-between gap-x-3 py-1 text-sm">
            <Link prefetch={false} href={gameHref(shot.match, locale)}
              className="flex min-h-11 flex-1 flex-wrap items-center gap-x-3 py-1 hover:underline focus-visible:outline-2">
              <span className="font-semibold">{shot.name} · {shot.minute}</span>
              <span className="text-slate-300">{teamName(shot.opponent, locale)} · {gameDate(shot.date, locale, true)}</span>
              {layer === 'shots' && shot.outcome === 'goals' && <span className="text-amber-200">{stats.goal}</span>}
            </Link>
            {url && <a href={url} target="_blank" rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center text-teal-200 hover:underline focus-visible:outline-2">{source} ↗</a>}
          </li>;
        })}
      </ul>
      {limit < evidence.length && <button type="button" onClick={() => setLimit(limit + 10)}
        className="min-h-11 cursor-pointer text-sm font-medium text-teal-200 hover:underline focus-visible:outline-2">
        {t.more} ({evidence.length - limit})
      </button>}
    </section>}
  </div>;
}
