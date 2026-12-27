'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import TeamCrest from '../components/TeamCrest';
import { teamName } from '../lib/footballNames';
import type { SiteLanguage } from '../lib/siteLanguages';
import type { Status } from '../lib/availability';
import { gameHref } from '../localizedGames/matchText';
import { copy, sheetDate } from './labels';

type Game = { id: number | null; date: string; opponent: string; team: string; selection: Status; score: string; url: string };
type Group = { key: string; games: Game[] };
const fills = {
  starting: 'h-full bg-sky-300', substitute: 'h-3/5 bg-teal-300',
  unused: 'h-1/3 bg-amber-200', absent: 'h-1/5 bg-rose-300',
};
const arrow = 'grid size-11 shrink-0 place-items-center rounded-full border border-white/15 hover:bg-white/10 disabled:opacity-25';

export default function Strip({ groups, lang }: { groups: Group[]; lang: SiteLanguage }) {
  const [cursor, setCursor] = useState({ group: 0, index: groups[0].games.length - 1 });
  const { group, index } = cursor;
  const active = groups[group].games[index];
  const t = copy[lang];
  const describe = (g: Game) => sheetDate(g.date, lang) + ' · ' + teamName(g.team, lang)
    + ' ' + g.score.replace('-', '–') + ' ' + teamName(g.opponent, lang) + ' · ' + t[g.selection];
  const fixture = <span className="flex min-w-0 items-center gap-2.5">
    <TeamCrest team={active.opponent} size={28} />
    <span className="min-w-0">
      <span className="block text-xs text-slate-300">{sheetDate(active.date, lang)} · {t[active.selection]}</span>
      <span className="block text-sm font-semibold sm:text-base">{teamName(active.team, lang)} {active.score.replace('-', '–')} {teamName(active.opponent, lang)} ↗</span>
    </span>
  </span>;
  return <>
    {groups.map(({ key, games }, i) => {
      const value = i === group ? index : games.length - 1;
      return <div key={key} className="mt-4">
        <div className="flex justify-between text-xs tabular-nums text-slate-300">
          <span>{sheetDate(games[0].date, lang)}</span><span>{sheetDate(games[games.length - 1].date, lang)}</span>
        </div>
        <div className="relative mt-2 rounded focus-within:ring-2 focus-within:ring-sky-200 focus-within:ring-offset-2 focus-within:ring-offset-slate-950">
          <div aria-hidden className={'flex items-end gap-[2px] sm:gap-1 ' + (groups.length === 1 ? 'h-24' : 'h-11')}>
            {games.map((g, j) => <span key={g.date} className={'flex h-full flex-1 items-end rounded-sm bg-white/5 ' +
              (i === group && j === index ? 'ring-2 ring-white' : '')}>
              <span className={'w-full rounded-sm motion-safe:transition-opacity ' + fills[g.selection]
                + (i === group && j === index ? '' : ' opacity-85')} />
            </span>)}
          </div>
          <input aria-label={t.fixtures + ' ' + key} aria-valuetext={describe(games[value])}
            type="range" min={0} max={games.length - 1} step={1} value={value}
            className="absolute inset-0 h-full w-full cursor-crosshair opacity-0"
            onFocus={() => setCursor({ group: i, index: value })}
            onChange={e => setCursor({ group: i, index: Number(e.currentTarget.value) })}
            onPointerMove={e => {
              if (e.pointerType !== 'mouse' || e.buttons !== 0) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const j = Math.min(games.length - 1, Math.max(0, Math.floor((e.clientX - rect.left) * games.length / rect.width)));
              if (i !== group || j !== index) setCursor({ group: i, index: j });
            }} />
        </div>
      </div>;
    })}
    <div className="mt-5 flex items-center justify-between gap-2 border-t border-white/10 pt-4">
      <button className={arrow} disabled={index === 0 && group === groups.length - 1}
        aria-label={{ en: 'Previous', es: 'Anterior', fr: 'Précédent', pt: 'Anterior', ca: 'Anterior' }[lang]}
        onClick={() => setCursor(index > 0 ? { group, index: index - 1 } : { group: group + 1, index: groups[group + 1].games.length - 1 })}><ChevronLeft size={18}/></button>
      <div aria-live="polite" className="min-w-0 hover:underline">
        {active.id !== null ? <Link prefetch={false} href={gameHref(active.id,lang)}>{fixture}</Link> :
          <a href={active.url} target="_blank" rel="noreferrer">{fixture}</a>}
      </div>
      <button className={arrow} disabled={index === groups[group].games.length - 1 && group === 0}
        aria-label={{ en: 'Next', es: 'Siguiente', fr: 'Suivant', pt: 'Próximo', ca: 'Següent' }[lang]}
        onClick={() => setCursor(index < groups[group].games.length - 1 ? { group, index: index + 1 } : { group: group - 1, index: 0 })}><ChevronRight size={18}/></button>
    </div>
  </>;
}
