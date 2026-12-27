'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { ThreatReport } from '../lib/attackingThreat';
import type { SiteLanguage } from '../lib/siteLanguages';
import { teamName, competitionName } from '../lib/footballNames';
import TeamCrest from '../components/TeamCrest';
import { gameDate, gameHref } from '../localizedGames/matchText';
import { labels, matchSource } from './labels';

export default function Timeline({ sample, ceiling, active, lang }: Pick<ThreatReport, 'sample' | 'ceiling' | 'active'> & { lang: SiteLanguage }) {
  const [index, setIndex] = useState(sample.length - 1);
  const current = sample[index];
  const t = labels[lang];
  const selected = current.values[active.key] ?? '–';
  const provider = active.key === 'third' ? matchSource(current, active.key)?.name : null;
  const match = teamName(current.team, lang) + ' ' + (current.score?.replace('-', '–') ?? '–') + ' ' + teamName(current.opponent, lang);
  const date = gameDate(current.date, lang, true);
  return <div className="min-w-0">
    <div className="relative mt-1 flex gap-px rounded focus-within:ring-2 focus-within:ring-sky-200 focus-within:ring-offset-2 focus-within:ring-offset-slate-950">
      <div className="absolute inset-x-0 top-6 h-32 border-y border-dashed border-white/10 sm:h-44">
        <div className="h-1/2 border-b border-dashed border-white/10" />
      </div>
      {sample.map((game, i) => {
        const value = game.values[active.key];
        return <div key={game.id} aria-hidden className={'relative flex min-w-0 flex-1 flex-col items-center rounded-md border-b-2 pt-6 pb-1 motion-safe:transition-colors ' +
          (i === index ? 'border-amber-200 bg-white/10' : 'border-transparent')}>
          <div className="relative flex h-32 w-full items-end justify-center sm:h-44">
            <div className={'relative w-[65%] max-w-12 rounded-t-sm ' + (i < active.before.played ? 'bg-[#768eb4]' : 'bg-sky-300')}
              style={{ height: value === null ? 0 : Math.max(1, value * 100 / ceiling) + '%' }}>
              <span className={'absolute bottom-full left-1/2 mb-1 -translate-x-1/2 text-[10px] font-semibold sm:text-sm ' +
                (i === index ? 'text-amber-200' : 'text-white')}>{value ?? '–'}</span>
            </div>
          </div>
          <TeamCrest team={game.opponent} size={24}
            className={'mt-2 max-w-full object-contain ' + (sample.length > 10 ? 'hidden sm:block' : '')} />
        </div>;
      })}
      <input type="range" min={0} max={sample.length - 1} value={index}
        aria-label={t.inspect} aria-valuetext={date + ' · ' + match + ' · ' + t[active.key] + ': ' + selected + (provider ? ' · ' + provider : '')}
        className="absolute inset-0 h-full w-full cursor-crosshair opacity-0"
        onPointerMove={e => {
          if (e.pointerType !== 'mouse' || e.buttons) return;
          const rect = e.currentTarget.getBoundingClientRect();
          setIndex(Math.max(0, Math.min(sample.length - 1, Math.floor((e.clientX - rect.left) * sample.length / rect.width))));
        }}
        onChange={e => setIndex(e.currentTarget.valueAsNumber)} />
    </div>
    <div className="my-2 flex justify-between text-xs text-slate-300">
      <span>{gameDate(sample[0].date, lang)}</span>
      {sample.length > 1 && <span>{gameDate(sample[sample.length - 1].date, lang)}</span>}
    </div>
    <div className="mt-4 flex items-center gap-3 border-t border-white/10 pt-4" aria-live="polite">
      <TeamCrest team={current.opponent} size={32} />
      <Link prefetch={false} href={gameHref(current.id, lang)} className="min-w-0 grow text-sm font-semibold hover:underline sm:text-base">
        {match} ↗
        <span className="mt-0.5 block text-xs font-normal text-slate-300">{date} · {competitionName(current.competition, lang)}
          {current.minutes !== null && ' · ' + current.minutes + '′'}{provider && ' · ' + provider}</span>
      </Link>
      <strong className="text-2xl text-amber-200" aria-label={t[active.key] + ': ' + selected}>{selected}</strong>
    </div>
  </div>;
}
