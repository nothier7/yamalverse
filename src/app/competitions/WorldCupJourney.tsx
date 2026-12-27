'use client';

import Link from 'next/link';
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight, Trophy } from 'lucide-react';
import { cupComparison, cupSelection, cupValue, type CupMetric } from '../lib/worldCupMetrics';
import WorldCupComparison from './WorldCupComparison';
import { gameLabels, type WorldCupRun } from '../lib/worldCup';
import { dateEs, type Locale } from '../lib/locale';
import { localizedPath } from '../lib/siteLanguages';
import { formatMatchDate } from '../lib/matchSummary';
import { shareUrl, track } from '../lib/engagement';
import RatingBadge from '../components/RatingBadge';
import TeamCrest from '../components/TeamCrest';
import PlayActions from '../playmaking/PlayActions';

const arrow = 'grid size-10 shrink-0 place-items-center rounded-full border border-white/15 enabled:cursor-pointer enabled:hover:bg-white/10 disabled:opacity-30';

type Props = { run: WorldCupRun; locale: Locale };

export default function WorldCupJourney(props: Props) {
  return <Suspense fallback={<Journey {...props} />}><SharedJourney {...props} /></Suspense>;
}

function SharedJourney(props: Props) {
  const query = useSearchParams();
  return <Journey {...props} query={query} />;
}

function Journey({ run, locale, query }: Props & { query?: Pick<URLSearchParams, 'get'> }) {
  const { games, year, won } = run;
  const es = locale === 'es';
  const view = cupComparison(run, query);
  const { selected, compare, metric, values: series, summary } = view;
  const game = games[selected];
  if (!game) return null;
  const { match, moment } = game;
  const labels = gameLabels(game, locale);
  const title = es ? 'Mundial ' + year : year + ' World Cup';
  const id = 'world-cup-' + year;
  const params = cupSelection(run, metric.key, selected, compare);
  const url = shareUrl((es ? '/es/mundial' : '/world-cup') + '#' + id, params);
  const picture = '/world-cup/chart?locale=' + locale + '&year=' + year + '&format=square&' + params;
  const scores = series.filter(n => n !== null);
  const min = Math.min(metric.key === 'speed' ? 29 : metric.key === 'rating' ? 6 : 0, ...scores);
  const max = Math.max(metric.key === 'speed' ? 33 : metric.key === 'rating' ? 9 : 1, ...scores);
  const points = series.map((v, i) => v === null ? null : {
    x: 100 * (i + 0.5) / games.length, y: 26 + 66 * (max - v) / (max - min),
  });
  function change(index: number, key: CupMetric = metric.key, other = index === compare ? selected : compare) {
    const target = new URL(window.location.href);
    const selection = cupSelection(run, key, index, other);
    target.searchParams.delete('compare');
    selection.forEach((v, k) => target.searchParams.set(k, v));
    window.history.replaceState(null, '', target);
    track('filter');
  }
  return (
    <section id={id} aria-label={title} className="mt-6 scroll-mt-20 overflow-hidden rounded-xl border border-white/10 bg-[#0d1432]">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4 sm:px-6 sm:pt-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h2 className="text-lg font-semibold tracking-tight sm:text-xl">{title}</h2>
          {won && <span className="flex items-center gap-1.5 text-sm font-semibold text-[#ffda73]">
            <Trophy aria-hidden size={16} />{es ? 'España campeona' : 'Spain crowned champions'}
          </span>}
        </div>
        <PlayActions key={url} locale={locale} url={url} image={picture} filename={`lamine-yamal-world-cup-${year}.png`} />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 px-4 text-sm text-slate-300 sm:px-6">
        <select value={metric.key} aria-label={es ? 'Estadística' : 'Statistic'}
          onChange={e => change(selected, view.available.find(m => m.key === e.target.value)?.key)}
          className="min-h-11 max-w-full cursor-pointer rounded-lg border border-white/20 bg-[#131f41] px-3 font-semibold text-white">
          {view.available.map(m => <option key={m.key} value={m.key}>{m[locale]}</option>)}
        </select>
        <span className="mr-auto font-medium tabular-nums">
          {metric.key === 'rating' ? es ? 'Media' : 'Average' : metric.key === 'speed' ? es ? 'Máxima' : 'Peak' : 'Total'}
          {' · '}<b className="text-white">{cupValue(summary, metric.key, locale)}</b>
          {view.count !== games.length && ' (' + view.count + '/' + games.length + ')'}
        </span>
        {metric.key === 'rating' && games.map((g, i) => g.match.goals ? (
          <button key={g.match.id} type="button" onClick={() => change(i)}
            className="min-h-10 cursor-pointer font-semibold text-amber-200 hover:underline">
            {g.match.goals === 1 ? es ? 'Gol ante ' : 'Goal vs ' : g.match.goals + (es ? ' goles ante ' : ' goals vs ')}
            {gameLabels(g, locale).opponent}{g.moment?.id === 308 && ' · 10′'} →
          </button>
        ) : null)}
        <label className="flex max-w-full flex-wrap items-center gap-2">{es ? 'Comparar con' : 'Compare with'}
          <select value={compare} className="min-h-11 cursor-pointer rounded-lg border border-white/20 bg-[#131f41] px-3 font-semibold text-sky-200"
            onChange={e => change(selected, metric.key, Number(e.target.value))}>
            <option value={-1}>{es ? 'Otro partido' : 'Another match'}</option>
            {games.map((g, i) => i === selected ? null :
              <option key={g.match.id} value={i}>{gameLabels(g, locale).opponent}</option>)}
          </select>
        </label>
      </div>
      <div className="mx-1 overflow-x-auto sm:mx-4">
        <div className="relative my-2 flex" style={{ minWidth: games.length * (metric.key === 'distance' ? 41 : 35) }}>
          <svg aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-28 w-full sm:h-36" viewBox="0 0 100 110" preserveAspectRatio="none">
            {[26, 59, 92].map(y => <line key={y} x1="0" x2="100" y1={y} y2={y} stroke="#98badc" strokeOpacity=".2" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />)}
            {points.map((point, i) => {
              const prev = points[i - 1];
              return point && prev && <line key={i} x1={prev.x} x2={point.x} y1={prev.y} y2={point.y} stroke="#7dd3fc" strokeWidth="2" vectorEffect="non-scaling-stroke" />;
            })}
          </svg>
          {games.map((item, i) => {
            const { opponent, score, stage } = gameLabels(item, locale);
            const point = points[i];
            const value = cupValue(series[i], metric.key, locale);
            return (
              <button type="button" key={item.match.id} aria-pressed={selected === i}
                aria-label={`${stage} · ${es ? 'España' : 'Spain'} ${score} ${opponent} · ${metric[locale]}: ${value}`}
                aria-controls={id + '-game'} onClick={() => change(i)}
                data-compare={i === compare}
                className="data-[compare=true]:border-sky-300 data-[compare=true]:bg-sky-300/10 relative min-w-0 flex-1 cursor-pointer rounded-md border-b-2 border-transparent pb-2 text-xs font-medium tabular-nums transition-colors hover:bg-white/5 focus-visible:outline-offset-[-2px] aria-pressed:border-amber-200 aria-pressed:bg-amber-200/[.07] motion-reduce:transition-none sm:text-sm">
                <span className="relative block h-28 sm:h-36">
                  <span className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2" style={{ top: (point?.y ?? 59) / 1.1 + '%' }}>
                    <span className="absolute bottom-full left-1/2 mb-1 -translate-x-1/2 font-bold text-white">{value}</span>
                    <span className={'mx-auto block size-2.5 rounded-full ring-2 ring-[#0d1432] ' + (!point ? 'invisible' : selected === i ? 'bg-amber-200' : 'bg-sky-300')} />
                  </span>
                </span>
                <TeamCrest team={item.match.opponent} size={24} className="mx-auto" />
                <span className="mt-1.5 hidden break-words text-sm text-slate-200 lg:block">{opponent}</span>
                <span className="mt-1 block font-semibold">{score}</span>
              </button>
            );
          })}
        </div>
      </div>
      <WorldCupComparison run={run} view={view} locale={locale} onPick={key => change(selected, key)} />
      <div id={id + '-game'} className="mt-3 flex items-start gap-2 border-t border-white/10 px-3 py-4 sm:gap-4 sm:px-6 sm:py-5">
        <button type="button" aria-label={es ? 'Partido anterior' : 'Previous match'} disabled={selected <= 0}
          onClick={() => change(selected - 1)} className={arrow}><ChevronLeft size={20} /></button>
        <div aria-live="polite" className="min-w-0 flex-1">
          <p className="text-xs font-medium text-slate-300">{labels.stage} · {es ? dateEs(match.date, 'full') : formatMatchDate(match.date, 'full')}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
            <Link href={(es ? '/es/partidos/' : '/matches/') + match.id} className="text-base font-semibold hover:underline sm:text-lg">
              {es ? 'España' : 'Spain'} {labels.score} {labels.opponent} →
            </Link>
            <RatingBadge locale={locale} rating={match.rating} />
            <span className="text-sm text-slate-300">{match.minutes ?? '–'}′ · {match.goals ?? '–'} G · {match.assists ?? '–'} A</span>
          </div>
          {moment && <p className="mt-2 max-w-[78ch] text-sm leading-relaxed text-slate-100">
            {moment[locale]}{' '}
            <a href={moment.source} className="whitespace-nowrap text-xs text-indigo-200 hover:underline">RFEF ↗</a>
          </p>}
          {moment && year === '2026' && <Link prefetch={false}
            className="mt-2 inline-flex min-h-10 items-center text-sm font-semibold text-sky-200 hover:underline"
            href={(localizedPath('/movement', locale) ?? '/movement') + '?fixture=' + moment.id}>
            {es ? 'Desmarques y rupturas de líneas' : 'Off the ball & breaking lines'} →
          </Link>}
        </div>
        <button type="button" aria-label={es ? 'Partido siguiente' : 'Next match'} disabled={selected >= games.length - 1}
          onClick={() => change(selected + 1)} className={arrow}><ChevronRight size={20} /></button>
      </div>
    </section>
  );
}
