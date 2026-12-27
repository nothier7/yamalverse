'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Trophy } from 'lucide-react';
import RatingBadge from '../components/RatingBadge';
import TeamCrest from '../components/TeamCrest';
import { dateEs, localeAlternates, type Locale } from '../lib/locale';
import { formatMatchDate } from '../lib/matchSummary';
import { shareUrl, track } from '../lib/engagement';
import type { UefaGame, UefaRun } from '../lib/uefaRuns';
import { chartUrl, gameLabels, metricName, metricText, timelineMetrics, timelineSelection, tournamentName, type TimelineMetric } from '../lib/uefaTimeline';
import PlayActions from '../playmaking/PlayActions';
import MatchBreakdown from './MatchBreakdown';

type Props = { runs: UefaRun[]; locale: Locale };
const arrow = 'grid size-10 shrink-0 place-items-center rounded-full border border-white/15 enabled:cursor-pointer enabled:hover:bg-white/10 disabled:opacity-30';

export default function UefaJourney({ runs, locale }: Props) {
  const query = useSearchParams();
  const selection = timelineSelection(runs, query);
  const viewport = useRef<HTMLDivElement>(null);
  const target = useRef<HTMLButtonElement>(null);
  const selectedId = selection?.game.match.id;
  useEffect(() => {
    const box = viewport.current;
    const button = target.current;
    if (!box || !button) return;
    const center = () => {
      box.scrollLeft = button.offsetLeft + (button.clientWidth - box.clientWidth) / 2;
    };
    center();
    const observer = new ResizeObserver(center);
    observer.observe(box);
    return () => observer.disconnect();
  }, [selectedId]);

  if (!selection) return null;
  const { run, game, index, values, heights, metric, peak } = selection;
  const { match } = game;
  const es = locale === 'es';
  const path = localeAlternates('/' + run.tournament, locale).canonical;
  const params = new URLSearchParams({ fixture: String(match.id), metric });
  const url = shareUrl(path + '#timeline', params);
  const title = tournamentName(run, locale);
  const labels = gameLabels(game, locale);
  const peakIndex = peak === null ? -1 : values.indexOf(peak);
  const seasonLabel = run.tournament === 'euros' ? es ? 'Año' : 'Year' : es ? 'Temporada' : 'Season';

  function choose(item: UefaGame, next: TimelineMetric = metric) {
    const location = new URL(window.location.href);
    location.searchParams.set('fixture', String(item.match.id));
    location.searchParams.set('metric', next);
    const split = location.searchParams.get('split');
    if ((split === 'Season' || split === 'Year') && location.searchParams.has('group')) {
      location.searchParams.set('group', runs.find(r => r.games.includes(item))?.label ?? run.label);
    }
    window.history.replaceState(null, '', location);
    track('filter');
  }

  return (
    <section id="timeline" aria-label={title} className="mt-6 scroll-mt-20 overflow-hidden rounded-xl border border-white/10 bg-[#0d1432]">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4 sm:px-6 sm:pt-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h2 className="text-lg font-semibold tracking-tight sm:text-xl">{runs.length === 1 ? title :
            run.tournament === 'champions-league' ? 'Champions League' : es ? 'Eurocopa' : 'EURO'}</h2>
          {runs.length > 1 && <label className="relative">
            <span className="sr-only">{seasonLabel}</span>
            <select value={run.label} className="min-h-10 cursor-pointer appearance-none rounded-lg border border-indigo-300/30 bg-[#1c264b] py-1 pr-9 pl-3 text-sm font-semibold hover:border-indigo-300"
              onChange={e => {
                const selected = runs.find(r => r.label === e.target.value)?.games.at(-1);
                if (selected) choose(selected);
              }}>
              {runs.map(item => <option key={item.label}>{item.label}</option>)}
            </select>
            <ChevronDown className="pointer-events-none absolute top-3 right-2" size={16} aria-hidden />
          </label>}
          {run.games.some(g => g.wonTitle) && <span className="flex items-center gap-1.5 text-sm font-semibold text-[#ffda73]">
            <Trophy aria-hidden size={16} />{es ? 'Campeón' : 'Champion'}
          </span>}
        </div>
        <PlayActions key={url} locale={locale} url={url} image={chartUrl(run.tournament, locale, params, true)}
          filename={'lamine-yamal-' + run.tournament + '-' + match.id + '-' + metric + '.png'} />
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 px-4 pt-3 text-sm sm:px-6">
        <div className="flex flex-wrap gap-x-3 text-xs font-medium sm:gap-x-5 sm:text-sm">
          {timelineMetrics.map(m => <button type="button" key={m} onClick={() => choose(game, m)}
            className="min-h-10 cursor-pointer border-b-2 border-transparent text-slate-300 hover:text-white aria-pressed:border-sky-300 aria-pressed:text-white"
            aria-pressed={metric === m}>{metricName(m, locale)}</button>)}
        </div>
        {peakIndex >= 0 && <button type="button" className="min-h-8 cursor-pointer text-xs font-semibold text-amber-200 hover:underline sm:text-sm"
          onClick={() => choose(run.games[peakIndex])}>
          {es ? 'Máx.' : 'Peak'} · {metricText(peak, metric, locale, true)} · {gameLabels(run.games[peakIndex], locale).opponent} →
        </button>}
      </div>
      <div ref={viewport} className="mx-2 overflow-x-auto sm:mx-4">
        <div className="relative mt-2 flex" style={{ minWidth: run.games.length * 44 }}>
          <svg aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-28 w-full sm:h-36" viewBox="0 0 100 100" preserveAspectRatio="none">
            {[23, 55, 87].map(y => <line key={y} x1="0" x2="100" y1={y} y2={y} stroke="#98badc" strokeOpacity=".2" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />)}
            {heights.map((h, i) => {
              const previous = heights[i - 1];
              if (h === null || previous == null) return null;
              const step = 100 / heights.length;
              return <line key={run.games[i].match.id} x1={(i - 0.5) * step} x2={(i + 0.5) * step} y1={87 - 64 * previous} y2={87 - 64 * h}
                stroke="#80d7ff" strokeWidth="2" vectorEffect="non-scaling-stroke" />;
            })}
          </svg>
          {run.games.map((item, i) => {
            const { opponent, score, stage } = gameLabels(item, locale);
            const h = heights[i];
            return (
              <button type="button" key={item.match.id} ref={i === index ? target : null} aria-pressed={i === index}
                aria-label={[stage, opponent, score, es ? dateEs(item.match.date) : formatMatchDate(item.match.date), metricName(metric, locale), metricText(values[i], metric, locale, true)].join(' · ')}
                aria-controls="uefa-fixture" onClick={() => choose(item)}
                className="relative min-w-0 flex-1 cursor-pointer rounded-md border-b-2 border-transparent pb-2 text-xs font-medium tabular-nums transition-colors hover:bg-white/5 focus-visible:outline-offset-[-2px] aria-pressed:border-amber-200 aria-pressed:bg-amber-200/[.07] motion-reduce:transition-none sm:text-sm">
                <span className="relative block h-28 sm:h-36">
                  <span className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 motion-safe:transition-[top]" style={{ top: (h === null ? 55 : 87 - 64 * h) + '%' }}>
                    <span className="absolute bottom-full left-1/2 mb-1 -translate-x-1/2 font-bold">{metricText(values[i], metric, locale)}</span>
                    <span className={'block size-2.5 rounded-full ring-2 ring-[#0d1432] ' + (h === null ? 'invisible' : values[i] === peak ? 'bg-amber-200' : 'bg-sky-300')} />
                  </span>
                </span>
                <TeamCrest team={item.match.opponent} size={24} className="mx-auto" />
                {run.games.length <= 8 && <span className="mt-1.5 hidden truncate px-1 text-sm text-slate-200 lg:block">{opponent}</span>}
                <span className="mt-1 block font-semibold">{score}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div id="uefa-fixture" className="mt-3 border-t border-white/10 px-3 py-4 sm:px-6">
        <div className="flex items-center gap-2 sm:gap-4">
          <button type="button" className={arrow} onClick={() => choose(run.games[index - 1])} disabled={index === 0}
            aria-label={es ? 'Partido anterior' : 'Previous match'}><ChevronLeft size={18} /></button>
          <div aria-live="polite" className="min-w-0 flex-1">
            <p className="text-xs font-medium text-slate-300">{labels.stage} · {es ? dateEs(match.date, 'full') : formatMatchDate(match.date, 'full')}</p>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
              <Link href={(es ? '/es/partidos/' : '/matches/') + match.id} prefetch={false} className="font-semibold hover:underline sm:text-lg">
                {labels.team} {labels.score} {labels.opponent} →
              </Link>
              <div className="flex items-center gap-2">
                <RatingBadge key={match.id} rating={match.rating} locale={locale} />
                <span className="text-sm text-slate-200">{match.minutes ?? '–'}′ · {match.goals ?? '–'} G · {match.assists ?? '–'} A</span>
              </div>
            </div>
          </div>
          <button type="button" className={arrow} onClick={() => choose(run.games[index + 1])} disabled={index === run.games.length - 1}
            aria-label={es ? 'Partido siguiente' : 'Next match'}><ChevronRight size={18} /></button>
        </div>
        <MatchBreakdown run={run} index={index} locale={locale} />
      </div>
    </section>
  );
}
