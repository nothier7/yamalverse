import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import TeamCrest from '../components/TeamCrest';
import RatingBadge from '../components/RatingBadge';
import { RANK_THRESHOLDS } from '../lib/bigGames';
import { dateEs, teamEs, type Locale } from '../lib/locale';
import { formatMatchDate } from '../lib/matchSummary';
import { playHref, type PlayReport, type MetricLine } from '../lib/playmaking';
import { covered, display, labels } from './labels';

type Props = { locale: Locale; report: PlayReport };
const focus = 'focus-visible:outline-2 focus-visible:outline-indigo-300';
const panel = 'rounded-xl border border-white/10 bg-slate-950/45 p-4 sm:p-5';
const heading = 'text-lg font-semibold tracking-tight text-white';

function Value({ line, locale, mode, max, color }: {
  line: MetricLine; locale: Locale; mode: 'per90' | 'total'; max: number; color: string;
}) {
  const value = line[mode];
  return (
    <>
      <span aria-hidden className="h-2.5 overflow-hidden rounded-sm bg-white/[0.07]">
        {value !== null && <span className={'block h-full rounded-sm ' + color} style={{ width: (max > 0 ? 100 * value / max : 0) + '%' }} />}
      </span>
      <span className="text-right font-semibold text-white tabular-nums">
        {value === null ? <><span aria-hidden>–</span><span className="sr-only">{labels[locale].missing}</span></> : display(line, mode, locale)}
      </span>
      <span className="text-right text-xs text-slate-300 tabular-nums">
        <span className="sr-only">{labels[locale].coverage}: </span>{covered(line, mode)}
      </span>
    </>
  );
}

function Timeline({ locale, report }: Props) {
  const { filters, series } = report;
  const { mode, stat } = filters;
  const names = labels[locale];
  const es = locale === 'es';
  const max = Math.max(0, ...series.map(p => p.line[mode] ?? 0));
  return (
    <section className={panel} aria-labelledby="creation-trend">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <h2 id="creation-trend" className={heading}>{es ? 'Evolución' : 'Progression'}</h2>
        {filters.period && <Link href={playHref(locale, { ...filters, period: null })} scroll={false} prefetch={false}
          className={'rounded text-sm text-indigo-200 hover:underline ' + focus}>{es ? 'Ver toda la carrera' : 'Show full career'}</Link>}
      </div>
      <div className="mt-1 flex items-end justify-between gap-2 text-xs text-slate-300">
        <span>{names[stat]} · {names[mode]}</span>
        <span>{names.coverage}</span>
      </div>
      {(['Club', 'International'] as const).map(scope => {
        const group = series.filter(p => p.scope === scope);
        if (!group.length) return null;
        return (
          <div className="mt-4 border-t border-white/10 pt-3" key={scope}>
            <h3 className="flex items-center gap-2 text-sm font-medium text-white">
              <TeamCrest team={scope === 'Club' ? 'Barcelona' : 'Spain'} size={18} />{names[scope]}
            </h3>
            <ul className="mt-1">
              {group.map(p => {
                const selected = filters.period === p.id;
                return <li key={p.id}>
                  <Link scroll={false} prefetch={false} href={playHref(locale, { ...filters, scope, period: selected ? null : p.id })}
                    aria-current={selected ? 'true' : undefined}
                    className={`-mx-2 grid min-h-11 grid-cols-[3.8rem_minmax(0,1fr)_2.5rem_2.6rem] items-center gap-1.5 rounded-lg px-2 text-sm hover:bg-white/[.07] sm:gap-3 ${focus} ${selected ? 'bg-indigo-400/15' : ''}`}>
                    <span className={selected ? 'font-semibold text-indigo-100' : 'text-slate-200'}>{p.label}</span>
                    <Value line={p.line} locale={locale} mode={mode} max={max} color={scope === 'Club' ? 'bg-indigo-300' : 'bg-teal-300'} />
                  </Link>
                </li>;
              })}
            </ul>
          </div>
        );
      })}
      <p className="mt-2 text-xs leading-5 text-slate-300">{es
        ? 'Elige una fila para filtrar los partidos. Cobertura: partidos con datos / partidos jugados.'
        : 'Select a row to filter the matches. Coverage shows games with data / appearances.'}</p>
    </section>
  );
}

function Opponents({ locale, report }: Props) {
  const es = locale === 'es';
  const { ranked, remaining, filters } = report;
  const { top, mode, stat } = filters;
  const names = labels[locale];
  const max = Math.max(ranked[mode] ?? 0, remaining[mode] ?? 0);
  return (
    <section aria-labelledby="creation-rank" className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="creation-rank" className={heading}>{es ? 'Por rival' : 'By opponent'}</h2>
        <nav aria-label={es ? 'Corte del ranking' : 'Opponent ranking cutoff'} className="flex items-center rounded-lg bg-white/5 p-0.5 text-xs">
          <span className="px-2 text-slate-300">Top</span>
          {RANK_THRESHOLDS.map(n => <Link prefetch={false} key={n} href={playHref(locale, { ...filters, top: n })} scroll={false}
            aria-current={top === n ? 'true' : undefined} aria-label={'Top ' + n}
            className={`grid size-9 place-items-center rounded-md font-semibold tabular-nums hover:bg-white/10 aria-current:bg-slate-700 aria-current:text-white ${focus}`}>{n}</Link>)}
        </nav>
      </div>
      <div className="mt-3 flex items-end justify-between gap-3 text-xs text-slate-300">
        <span>{names[stat]} · {names[mode]}</span><span>{names.coverage}</span>
      </div>
      {[ranked, remaining].map((line, i) => (
        <div key={i} className="grid min-h-11 grid-cols-[5rem_minmax(0,1fr)_2.5rem_3rem] items-center gap-1 text-sm sm:gap-2">
          <span>{i === 0 ? 'Top ' + top : names.remaining}</span>
          <Value line={line} locale={locale} mode={mode} max={max} color={i === 0 ? 'bg-amber-200' : 'bg-slate-400'} />
        </div>
      ))}
      <p className="mt-1 text-xs leading-5 text-slate-300">{es
        ? 'Ranking UEFA de clubes y FIFA de selecciones. Otros partidos incluye rivales sin clasificación verificada.'
        : 'UEFA club and FIFA national team rankings. Other games include opponents without a verified ranking.'}</p>
    </section>
  );
}

function Best({ locale, report }: Props) {
  const { best, filters } = report;
  const es = locale === 'es';
  return (
    <section className={panel} aria-labelledby="creation-best">
      <h2 id="creation-best" className={heading}>{es ? 'Mejores partidos' : 'Best performances'}</h2>
      <p className="mt-1 text-xs text-slate-300">{labels[locale][filters.stat]} · {es ? 'Total del partido' : 'Match totals'}</p>
      {best.length === 0 ? <p className="mt-3 text-sm text-slate-300">{es ? 'Ningún partido con un valor positivo registrado.' : 'No games with a positive recorded count.'}</p> :
        <ol className="mt-2 divide-y divide-white/10">
          {best.map(({ row, value }) => (
            <li key={row.id}>
              <Link prefetch={false} href={(es ? '/es/partidos/' : '/matches/') + row.id}
                className={'flex min-h-14 items-center gap-2 rounded-sm py-2 hover:text-indigo-200 sm:gap-3 ' + focus}>
                <span className="min-w-6 text-center text-xl font-bold text-indigo-200 tabular-nums">{value}</span>
                <TeamCrest team={row.opponent} size={24} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-sm font-medium">{es ? teamEs(row.opponent) : row.opponent}</span>
                  <span className="text-xs text-slate-300">
                    <time dateTime={row.date}>{es ? dateEs(row.date, 'full') : formatMatchDate(row.date, 'full')}</time>
                    {row.minutes !== null && ' · ' + row.minutes + '′'}
                  </span>
                </span>
                <RatingBadge locale={locale} rating={row.rating} />
                <ChevronRight aria-hidden className="size-4 shrink-0 text-slate-400" />
              </Link>
            </li>
          ))}
        </ol>}
    </section>
  );
}

export default function Breakdown(props: Props) {
  return (
    <div className="mt-4 grid gap-4 lg:grid-cols-[1.15fr_1fr] lg:items-start">
      <Timeline {...props} />
      <div className="grid min-w-0 gap-4"><Opponents {...props} /><Best {...props} /></div>
    </div>
  );
}
