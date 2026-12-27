'use client';

import Link from 'next/link';
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight, Trophy } from 'lucide-react';
import { gameLabels, type WorldCupRun } from '../lib/worldCup';
import { dateEs, teamEs, type Locale } from '../lib/locale';
import { localizedPath } from '../lib/siteLanguages';
import { formatMatchDate } from '../lib/matchSummary';
import { shareUrl, track } from '../lib/engagement';
import RatingBadge from '../components/RatingBadge';
import TeamCrest from '../components/TeamCrest';
import PlayActions from '../playmaking/PlayActions';

const arrow = 'grid size-10 shrink-0 place-items-center rounded-full border border-white/15 enabled:cursor-pointer enabled:hover:bg-white/10 disabled:opacity-30';

function speedLabel(value: number, locale: Locale) {
  return value.toFixed(1).replace('.', locale === 'es' ? ',' : '.');
}

function FifaStats({ data, locale }: { data: NonNullable<WorldCupRun['games'][number]['moment']>['fifa']; locale: Locale }) {
  const es = locale === 'es';
  const url = 'https://www.fifatrainingcentre.com/media/native/tournaments/fifa-world-cup/2026/PMSR-' + data.document + '.pdf#page=';
  return (
    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs leading-6 tabular-nums text-slate-300">
      <a className="hover:underline" href={url + data.speedPage}>
        {es ? 'Velocidad punta' : 'Top speed'} <b className="text-white">{speedLabel(data.topSpeed, locale)} km/h</b>
      </a>
      <a className="hover:underline" href={url + data.speedPage}>
        {es ? 'Distancia' : 'Distance'} <b className="text-white">{(data.metres / 1000).toFixed(2).replace('.', es ? ',' : '.')} km</b>
      </a>
      <a className="hover:underline" href={url + data.speedPage}>
        {es ? 'Esprints' : 'Sprints'} <b className="text-white">{data.sprints}</b>
      </a>
      <a className="hover:underline" href={url + data.blocksPage}>
        {es ? 'Bloqueos FIFA' : 'FIFA blocks'} <b className="text-white">{data.blocks}</b>
      </a>
      <a className="text-indigo-200 hover:underline" href={url + data.speedPage}>FIFA PDF ↗</a>
    </div>
  );
}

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
  const index = games.findIndex(g => String(g.match.id) === query?.get('fixture'));
  const showSpeed = run.peakSpeed !== null && query?.get('metric') === 'speed' && index >= 0;
  const selected = index < 0 ? games.length - 1 : index;
  const game = games[selected];
  if (!game) return null;
  const { match, moment } = game;
  const labels = gameLabels(game, locale);
  const title = es ? 'Mundial ' + year : year + ' World Cup';
  const id = 'world-cup-' + year;
  const params = new URLSearchParams({ fixture: String(match.id) });
  if (showSpeed) params.set('metric', 'speed');
  const url = shareUrl((es ? '/es/mundial' : '/world-cup') + '#' + id, params);
  const name = (team: string | null) => es ? teamEs(team) : team;
  const scored = games.filter(g => g.match.goals);
  const series = games.map(g => showSpeed ? g.moment?.fifa.topSpeed ?? null : g.rating);
  const scores = series.filter(n => n !== null);
  const min = Math.min(showSpeed ? 29 : 6, ...scores);
  const max = Math.max(showSpeed ? 33 : 9, ...scores);
  const points = series.map((rating, i) => rating === null ? null : {
    x: 100 * (i + 0.5) / games.length, y: 26 + 66 * (max - rating) / (max - min),
  });
  function change(index: number, speed = showSpeed) {
    const target = new URL(window.location.href);
    target.searchParams.set('fixture', String(games[index].match.id));
    if (speed) target.searchParams.set('metric', 'speed');
    else target.searchParams.delete('metric');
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
        <PlayActions key={url} locale={locale} url={url} image={`/world-cup/chart?locale=${locale}&year=${year}&format=square`} filename={`lamine-yamal-world-cup-${year}.png`} />
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-2 px-4 pt-4 text-sm text-slate-300 sm:px-6">
        {run.peakSpeed === null ? <span>{es ? 'Valoración por partido' : 'Rating by match'}</span> :
          <div className="flex gap-4 text-sm font-medium">
            {[es ? 'Valoración' : 'Rating', es ? 'Velocidad punta (km/h)' : 'Top speed (km/h)'].map((label, i) =>
              <button key={label} type="button" className="min-h-10 cursor-pointer border-b-2 border-transparent text-slate-300 hover:text-white aria-pressed:border-sky-300 aria-pressed:text-white"
                aria-pressed={showSpeed === (i === 1)} onClick={() => change(selected, i === 1)}>{label}</button>)}
          </div>}
        {showSpeed && run.peakSpeed !== null ? <span className="font-semibold text-[#ffda73]">{es ? 'Máxima' : 'Peak'} · {speedLabel(run.peakSpeed, locale)} km/h</span> : scored.map(g => <button key={g.match.id} type="button" onClick={() => change(games.indexOf(g))}
          className="min-h-9 cursor-pointer font-semibold text-[#ffda73] hover:underline">
          {g.match.goals === 1 ? es ? 'Gol ante ' : 'Goal vs ' : g.match.goals + (es ? ' goles ante ' : ' goals vs ')}
          {name(g.match.opponent)}{g.moment?.id === 308 && ' · 10′'} →
        </button>)}
      </div>
      <div className="mx-1 overflow-x-auto sm:mx-4">
        <div className="relative my-2 flex" style={{ minWidth: games.length * 34 }}>
          <svg aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-28 w-full sm:h-36" viewBox="0 0 100 110" preserveAspectRatio="none">
            {[26, 59, 92].map(y => <line key={y} x1="0" x2="100" y1={y} y2={y} stroke="#98badc" strokeOpacity=".2" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />)}
            {points.map((point, i) => {
              const prev = points[i - 1];
              return point && prev && <line key={i} x1={prev.x} x2={point.x} y1={prev.y} y2={point.y} stroke="#7dd3fc" strokeWidth="2" vectorEffect="non-scaling-stroke" />;
            })}
          </svg>
          {games.map((item, i) => {
            const { opponent, score, stage, rating } = gameLabels(item, locale);
            const point = points[i];
            const value = showSpeed && item.moment ? speedLabel(item.moment.fifa.topSpeed, locale) : rating;
            return (
              <button type="button" key={item.match.id} aria-pressed={selected === i}
                aria-label={`${stage} · ${es ? 'España' : 'Spain'} ${score} ${opponent} · ${value}${showSpeed ? ' km/h' : ''}`}
                aria-controls={id + '-game'} onClick={() => change(i)}
                className="relative min-w-0 flex-1 cursor-pointer rounded-md border-b-2 border-transparent pb-2 text-xs font-medium tabular-nums transition-colors hover:bg-white/5 focus-visible:outline-offset-[-2px] aria-pressed:border-amber-200 aria-pressed:bg-amber-200/[.07] motion-reduce:transition-none sm:text-sm">
                <span className="relative block h-28 sm:h-36">
                  <span className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2" style={{ top: (point?.y ?? 59) / 1.1 + '%' }}>
                    <span className="absolute bottom-full left-1/2 mb-1 -translate-x-1/2 font-bold text-white">{value}</span>
                    <span className={'mx-auto block size-2.5 rounded-full ring-2 ring-[#0d1432] ' + (!point ? 'invisible' : (showSpeed ? item.moment?.fifa.topSpeed === run.peakSpeed : item.match.goals) ? 'bg-amber-200' : 'bg-sky-300')} />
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
          {moment && <FifaStats locale={locale} data={moment.fifa} />}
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
