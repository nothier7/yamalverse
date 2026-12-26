'use client';

import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import Link from 'next/link';
import type { Ref } from 'react';
import RatingBadge from '../components/RatingBadge';
import TeamCrest from '../components/TeamCrest';
import { competitionName, teamName } from '../lib/footballNames';
import { readMatchScore } from '../lib/matchSummary';
import type { CalendarMatch } from '../lib/performanceCalendar';
import { localizedPath, type SiteLanguage } from '../lib/siteLanguages';
import { cardText, gameDate, gameHref } from '../localizedGames/matchText';
import { labels } from './labels';

const action = 'inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-teal-200 disabled:cursor-default disabled:opacity-30';

export default function MatchDialog({ dialog, matches, index, select, lang }: {
  dialog: Ref<HTMLDialogElement>; matches: CalendarMatch[]; index: number; select: (index: number) => void; lang: SiteLanguage;
}) {
  const t = labels[lang];
  const match = matches[index];
  const score = readMatchScore(match.result_score);
  const card = (localizedPath('/stat-cards', lang) ?? '/stat-cards') + '?match=' + match.id;
  return <dialog ref={dialog} aria-labelledby="calendar-game" className="fixed inset-0 m-auto max-h-[90dvh] w-[min(26rem,92vw)] overflow-y-auto rounded-2xl border border-slate-600 bg-[#101c34] p-4 text-slate-100 backdrop:bg-slate-950/75 sm:p-5">
    <div className="flex items-center gap-2">
      <button type="button" className={action} disabled={!index} aria-label={t.previous} onClick={() => select(index - 1)}>
        <ChevronLeft className="size-5" aria-hidden />
      </button>
      <span className="text-xs tabular-nums text-slate-300">{index + 1} / {matches.length}</span>
      <button type="button" className={action} disabled={index === matches.length - 1} aria-label={t.next} onClick={() => select(index + 1)}>
        <ChevronRight className="size-5" aria-hidden />
      </button>
      <form method="dialog" className="ml-auto">
        <button type="submit" aria-label={t.close} className={action}><X className="size-5" aria-hidden /></button>
      </form>
    </div>
    <div aria-live="polite" aria-atomic="true">
      <h2 id="calendar-game" className="mt-3 text-sm text-teal-200">
        <time dateTime={match.date}>{gameDate(match.date, lang, true)}</time> · {competitionName(match.competition, lang)}
      </h2>
      <div className="my-4 grid grid-cols-[1fr_auto] items-center gap-2 text-lg font-semibold tabular-nums text-white">
        <span className="flex items-center gap-3"><TeamCrest team={match.team} size={24} />{teamName(match.team, lang)}</span>
        <span>{score?.teamScore ?? '–'}</span>
        <span className="flex items-center gap-3"><TeamCrest team={match.opponent} size={24} />{teamName(match.opponent, lang)}</span>
        <span>{score?.opponentScore ?? '–'}</span>
      </div>
      <dl className="grid grid-cols-2 items-end gap-y-4 border-y border-slate-700 py-4 text-center text-xs text-slate-300 min-[390px]:grid-cols-4">
        <div>
          <dt>{t.rating}</dt>
          <dd className="mt-2 flex justify-center"><RatingBadge key={match.id} locale={lang} rating={match.rating} /></dd>
        </div>
        {(['goals', 'assists', 'minutes'] as const).map(key => (
          <div key={key}>
            <dt>{t[key]}</dt>
            <dd className="mt-2 text-xl leading-9 font-semibold tabular-nums text-white">{match[key] ?? '–'}</dd>
          </div>
        ))}
      </dl>
    </div>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-1 text-sm font-medium">
      <Link href={gameHref(match.id, lang)} prefetch={false} className={action + ' px-2'}>{cardText[lang].details} →</Link>
      <Link href={card} prefetch={false} className={action + ' bg-teal-200 px-3 text-slate-950 hover:bg-teal-100'}>{t.card}</Link>
    </div>
  </dialog>;
}
