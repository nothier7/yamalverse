'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useRef } from 'react';
import TeamCrest from '../components/TeamCrest';
import { shareUrl, track } from '../lib/engagement';
import { competitionName, teamName } from '../lib/footballNames';
import { pitchCompetitions, pitchHref, pitchImage, pitchMetrics, pitchParams, pitchReport, type PitchFilters } from '../lib/pitchMaps';
import type { PitchGame } from '../lib/pitchMapsData';
import { localizedPath, type SiteLanguage } from '../lib/siteLanguages';
import { cardText, gameDate, gameHref } from '../localizedGames/matchText';
import PlayActions from '../playmaking/PlayActions';
import { context, labels } from './labels';
import MapPanel from './Map';

const field = 'min-h-11 w-full min-w-0 cursor-pointer truncate rounded-lg border border-white/15 bg-[#171e40] px-2 text-sm font-medium scheme-dark transition-colors hover:border-sky-300/70';
const row = 'grid grid-cols-[minmax(0,1fr)_41%] items-center gap-2 text-right text-sm md:grid-cols-[minmax(0,1.7fr)_repeat(5,minmax(0,1fr))]';
const link = 'font-medium text-indigo-200 hover:underline';

export default function Explorer({ games, locale, version }: { games: PitchGame[]; locale: SiteLanguage; version: string }) {
  const query = useSearchParams();
  const report = pitchReport(games, query);
  const panel = useRef<HTMLElement>(null);
  const t = labels[locale];
  if (!report) return <p>{t.noData}</p>;
  const { available, periods, sample, match, filters } = report;
  const { competition, period, metric, fixture } = filters;
  const url = shareUrl(localizedPath('/pitch-maps', locale) ?? '/pitch-maps', pitchParams(filters));
  const sorted = [...sample].reverse();
  const periodLabel = report.bySeason ? t.seasons : t.years;

  function select(change: Partial<PitchFilters>) {
    const next = pitchHref(locale, { ...filters, ...change });
    if (next === window.location.pathname + window.location.search) return;
    window.history.replaceState(null, '', next);
    track('filter');
  }

  function record(game: PitchGame) {
    const selected = fixture === game.id;
    return <li key={game.id} className="border-t border-white/10">
      <button type="button" className={row + ' min-h-16 w-full cursor-pointer py-2 hover:bg-white/5 aria-pressed:bg-sky-300/10'}
        aria-pressed={selected} aria-controls="pitch-view"
        onClick={() => {
          select({ fixture: selected ? null : game.id });
          panel.current?.focus({ preventScroll: true });
          panel.current?.scrollIntoView({ block: 'start' });
        }}>
        <span className="flex min-w-0 items-center gap-2 text-left">
          <TeamCrest team={game.opponent} size={24} />
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">{teamName(game.opponent, locale)}</span>
            <span className="text-xs text-slate-300">{gameDate(game.date, locale)} {game.date.slice(0,4)}</span>
          </span>
        </span>
        {pitchMetrics.map(key => <span key={key} className={metric === key ? 'text-base font-semibold text-white' : 'hidden text-slate-300 md:block'}>
          <span className="sr-only">{t[key]}: </span>
          {game[key].total ?? '–'}{game[key].zones === null && <sup>*</sup>}
        </span>)}
      </button>
    </li>;
  }

  return <>
    <section ref={panel} id="pitch-view" aria-label={t.page} tabIndex={-1} className="scroll-mt-20 focus:outline-none">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_0.8fr_1.45fr]">
        <select className={field} aria-label={t.competition} value={competition ?? ''}
          onChange={e => select({ competition: available.find(code => code === e.target.value) ?? null, period: null, fixture: null })}>
          <option value="">{t.all}</option>
          {available.map(code => <option key={code} value={code}>{competitionName(pitchCompetitions[code], locale)}</option>)}
        </select>
        <select className={field} aria-label={periodLabel} value={period ?? ''}
          onChange={e => select({ period: e.target.value || null, fixture: null })}>
          <option value="">{periodLabel}</option>
          {periods.map(p => <option key={p} value={p}>{p.replace('-', '/')}</option>)}
        </select>
        <select className={field + ' col-span-2 sm:col-span-1'} aria-label={t.match} value={fixture ?? ''}
          onChange={e => select({ fixture: Number(e.target.value) || null })}>
          <option value="">{t.allGames} ({sample.length})</option>
          {sorted.map(game => <option key={game.id} value={game.id}>{gameDate(game.date, locale, true)} · {teamName(game.opponent, locale)}</option>)}
        </select>
      </div>
      <div className="mt-4 overflow-hidden rounded-2xl border border-white/10 bg-[#0b1330]">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-white/10 px-3 py-3 sm:px-6">
          <div className="flex w-full flex-wrap gap-1 rounded-lg bg-white/5 p-1 text-sm font-semibold">
            {pitchMetrics.map(key => <button type="button" key={key} aria-pressed={metric === key}
              onClick={() => select({ metric: key })}
              className="min-h-11 grow basis-[44%] cursor-pointer rounded-md px-2 text-slate-300 motion-safe:transition-colors hover:text-white aria-pressed:bg-[#253660] aria-pressed:text-white md:basis-0">
              {t[key]}
            </button>)}
          </div>
          <h2 className="font-semibold tracking-tight sm:text-lg" aria-live="polite">{context(report, locale)}</h2>
          <PlayActions key={url} locale={locale} image={pitchImage(locale, filters, true) + '&v=' + version} url={url}
            filename={['lamine-yamal', 'pitch', fixture ?? competition ?? 'uefa', period, metric].filter(Boolean).join('-') + '.png'} />
        </div>
        <div className="px-3 py-4 sm:px-6 sm:py-5">
          <MapPanel report={report} locale={locale} />
          {match && <div className="mt-3 flex flex-wrap justify-between gap-3 border-t border-white/10 pt-3 text-sm">
            <button className={link + ' cursor-pointer'} type="button" onClick={() => select({ fixture: null })}>← {t.allGames}</button>
            <a className={link} href={match.url}>UEFA ↗</a>
            <Link href={gameHref(match.id, locale)} className={link}>{cardText[locale].details} →</Link>
          </div>}
        </div>
      </div>
    </section>
    <section className="mt-7">
      <h2 className="text-xl font-semibold">{t.count} · {sample.length}</h2>
      {sample.some(g => pitchMetrics.some(key => !g[key].zones)) && <p className="mt-2 text-xs text-slate-300">* {t.noMap}</p>}
      <div className={row + ' mt-3 pb-2 text-slate-300'}>
        <span className="text-left">{t.match}</span>
        {pitchMetrics.map(key => <span key={key} className={metric === key ? 'font-semibold text-white' : 'hidden md:block'}>{t[key]}</span>)}
      </div>
      <ul>{sorted.slice(0, 5).map(record)}</ul>
      {sorted.length > 5 && <details>
        <summary className="cursor-pointer py-3 text-sm font-medium text-sky-200">{t.more} ({sorted.length})</summary>
        <ul>{sorted.slice(5).map(record)}</ul>
      </details>}
    </section>
  </>;
}
