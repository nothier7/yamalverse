import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import TeamCrest from '../components/TeamCrest';
import type { Locale } from '../lib/locale';
import { archiveHref } from '../lib/matchArchive';
import { pressureHref, type PressureFilters, type PressureOpponent, type PressureReport } from '../lib/pressure';
import { plotLabels, pressurePlot } from '../lib/pressurePlot';
import { format, games, rate, teamName, text } from './labels';

const ticks = [0, 1, 2, 3, 4];
const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-200';

function Detail({ point, filters, locale }: { point: PressureOpponent; filters: PressureFilters; locale: Locale }) {
  const es = locale === 'es';
  const t = text[locale];
  const period = filters.period?.split(':')[1];
  const href = archiveHref({
    scope: filters.team, competition: filters.competition === 'all' ? '' : filters.competition,
    search: point.search, page: 1,
    period: !period ? { kind: 'all' } : filters.team === 'Club'
      ? { kind: 'season', value: period } : { kind: 'year', value: Number(period) },
  }, locale);
  return (
    <div aria-live="polite" aria-atomic="true" className="flex flex-col justify-center border-t border-white/10 bg-white/[.025] p-4 sm:px-5 lg:border-l lg:border-t-0">
      <div className="flex items-center gap-3">
        <TeamCrest team={point.name} size={36} />
        <div>
          <h3 className="text-xl font-semibold tracking-tight">{teamName(point.name, locale)}</h3>
          <p className="text-xs text-slate-300">{point.covered}/{point.games} {games(point.games, locale)} · {point.minutes} min</p>
        </div>
      </div>
      <dl className="mt-3 divide-y divide-white/10 text-sm tabular-nums">
        {[
          [t.fouls90, format(point.y, locale), point.fouls + ' ' + (es ? 'faltas' : 'fouls')],
          [t.dribbles90, format(point.x, locale), point.dribbles + ' ' + (es ? 'regates' : 'dribbles')],
          [t.duels, rate(point.winRate, locale), point.duelGames ? point.wins + '/' + point.duels + ' · ' + point.duelGames + '/' + point.games + ' ' + games(point.games, locale) : '–'],
        ].map(([label, value, detail]) => (
          <div key={label} className="flex items-center justify-between gap-3 py-2">
            <dt>{label}<span className="block text-xs text-slate-400">{detail}</span></dt>
            <dd className="text-2xl font-semibold tracking-tight">{value}</dd>
          </div>
        ))}
      </dl>
      <Link className={focus + ' mt-2 flex min-h-9 items-center gap-1 self-start rounded text-sm font-semibold text-teal-200 hover:underline'} href={href}>
        {es ? 'Ver partidos' : 'View matches'} <ArrowRight size={15} aria-hidden />
      </Link>
    </div>
  );
}

type Props = Pick<PressureReport, 'filters' | 'opponents'> & { locale: Locale };

export default function Scatter({ filters, opponents, locale }: Props) {
  const es = locale === 'es';
  const t = text[locale];
  const selected = opponents.find(p => p.slug === filters.opponent) ?? opponents[0];
  if (!selected) return <p className="border-t border-white/10 p-6 text-center text-sm text-slate-300">{t.none}</p>;
  const plot = pressurePlot(opponents);
  const dots = plot.dots.map(dot => ({ ...dot, name: teamName(dot.name, locale) }));
  const labels = plotLabels({ ...plot, dots }, selected.slug, 410, 240, 12, 5);
  const href = (opponent: string) => pressureHref(locale, { ...filters, opponent });
  return (
    <>
      <div className="grid border-t border-white/10 lg:grid-cols-[1fr_19rem]">
        <figure className="min-w-0 px-5 py-4 sm:px-7">
          <figcaption className="text-xs font-medium text-slate-200">{t.fouls90} ↑</figcaption>
          <div className="@container relative mb-9 ml-6 mr-1 mt-6 h-60 tabular-nums">
            {ticks.map(i => (
              <div aria-hidden key={i} className="pointer-events-none absolute inset-0 text-xs text-slate-400">
                <div className="absolute inset-x-0 border-t border-white/10" style={{ bottom: i * 25 + '%' }}>
                  <span className="absolute right-full -translate-y-1/2 pr-2">{plot.maxY * i / 4}</span>
                </div>
                <div className="absolute inset-y-0 border-l border-white/10" style={{ left: i * 25 + '%' }}>
                  <span className="absolute top-full -translate-x-1/2 pt-2">{plot.maxX * i / 4}</span>
                </div>
              </div>
            ))}
            {labels.map(label => (
              <span key={label.slug} aria-hidden style={{ left: label.left * 100 + '%', top: label.top * 100 + '%' }}
                className={'pointer-events-none absolute hidden -translate-1/2 whitespace-nowrap text-xs font-medium @[410px]:block ' +
                  (label.slug === selected.slug ? 'text-teal-200' : 'text-slate-300')}>{label.name}</span>
            ))}
            {dots.map((dot, i) => {
              const active = dot.slug === selected.slug;
              const point = opponents[i];
              const info = dot.name + ' · ' + t.fouls90 + ': ' + format(point.y, locale) + ' · ' + t.dribbles90 + ': ' + format(point.x, locale);
              return (
                <Link key={dot.slug} href={href(dot.slug)} scroll={false} prefetch={false} aria-current={active ? 'true' : undefined}
                  aria-label={info} title={info}
                  style={{ left: dot.left * 100 + '%', top: dot.top * 100 + '%' }}
                  className={focus + ' group absolute grid size-6 -translate-1/2 place-items-center rounded-full aria-current:z-10 hover:z-20 focus-visible:z-20'}>
                  <span className={'rounded-full border-2 border-slate-950 group-hover:bg-white ' +
                    (active ? 'size-4 bg-teal-300 ring-2 ring-teal-200' : 'size-3.5 bg-indigo-300')} />
                  <span aria-hidden className={'pointer-events-none absolute z-10 hidden whitespace-nowrap rounded bg-slate-700 px-2 py-1 text-xs font-semibold shadow group-hover:block group-focus-visible:block ' +
                    (dot.top < .3 ? 'top-full ' : 'bottom-full ') + (dot.left < .5 ? 'left-0' : 'right-0')}>{dot.name}</span>
                </Link>
              );
            })}
          </div>
          <p className="text-right text-xs font-medium text-slate-200">{t.dribbles90} →</p>
        </figure>
        <Detail point={selected} filters={filters} locale={locale} />
      </div>
      <div id="opponent-rates" className="max-h-80 scroll-mt-20 overflow-auto border-t border-white/10">
        <table className="w-full text-right text-xs tabular-nums sm:text-sm">
          <caption className="sr-only">{es ? 'Rivales por faltas recibidas por 90 minutos' : 'Opponents ranked by fouls drawn per 90'}</caption>
          <thead className="sticky top-0 z-10 bg-[#181f3a] text-xs text-slate-300">
            <tr>
              <th scope="col" className="py-2 pl-3 text-left sm:pl-5">{t.opponents} ({opponents.length})</th>
              <th scope="col" className="hidden px-2 sm:table-cell">{es ? 'Partidos' : 'Games'}</th>
              <th scope="col" className="px-1">Min</th>
              <th scope="col" className="px-1">{es ? 'Regates' : 'Dribbles'} / 90</th>
              <th scope="col" aria-sort="descending" className="px-1 pr-3 sm:pr-5">{es ? 'Faltas' : 'Fouls'} / 90 ↓</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {opponents.map(p => (
              <tr key={p.slug} className={p.slug === selected.slug ? 'bg-teal-300/10 text-teal-100' : 'hover:bg-white/5'}>
                <th scope="row" className="pl-3 text-left font-medium sm:pl-5">
                  <Link prefetch={false} href={href(p.slug) + '#pressure-plot'} aria-current={p.slug === selected.slug ? 'true' : undefined}
                    className={focus + ' flex min-h-10 items-center gap-2 py-1 hover:underline'}>
                    <TeamCrest team={p.name} size={17} />{teamName(p.name, locale)}
                  </Link>
                </th>
                <td className="hidden px-2 sm:table-cell">{p.covered}/{p.games}</td>
                <td className="px-1">{p.minutes}</td>
                <td className="px-1">{format(p.x, locale)}</td>
                <td className="px-1 pr-3 font-semibold sm:pr-5">{format(p.y, locale)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
