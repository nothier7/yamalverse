import Link from 'next/link';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { performanceText, type BigGameMetric, type BigGameReport } from '../lib/bigGameReport';
import type { Locale } from '../lib/locale';

const measures = [
  ['ga', 'G+A / 90', 'G+A / 90'],
  ['dribbles', 'Dribbles won / 90', 'Regates logrados / 90'],
  ['keyPasses', 'Key passes / 90', 'Pases clave / 90'],
  ['bigChances', 'Big chances created / 90', 'Grandes ocasiones creadas / 90'],
  ['fouls', 'Fouls drawn / 90', 'Faltas recibidas / 90'],
  ['duels', 'Duels won', 'Duelos ganados'],
  ['rating', 'Avg. rating', 'Nota media'],
] as const;

type Props = { report: BigGameReport; locale: Locale };
const link = 'inline-flex items-center gap-1 rounded text-sm font-medium text-indigo-200 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2';

function Result({ report, locale, metric, group }: Props & { metric: BigGameMetric; group: 'selected' | 'other' }) {
  const { value, count } = report[group][metric];
  const selected = group === 'selected';
  const total = selected ? report.totals.appearances : report.otherCount;
  const max = metric === 'duels' ? 100 : metric === 'rating' ? 10
    : Math.max(report.selected[metric].value ?? 0, report.other[metric].value ?? 0);
  return (
    <td className="py-1.5 align-middle">
      <div className={`flex flex-wrap items-baseline gap-x-1.5 ${selected ? '' : 'justify-end'}`}>
        <span className="font-semibold text-white">{performanceText(metric, value, locale)}</span>
        {count < total && <span className="text-xs text-slate-400">
          <span className="sr-only">{locale === 'es' ? 'Partidos con datos: ' : 'Matches covered: '}</span>{count}/{total}
        </span>}
      </div>
      {value !== null && <div aria-hidden="true" className="mt-1 h-1 overflow-hidden rounded-full bg-white/10">
        <div className={`h-full rounded-full ${selected ? 'bg-teal-300' : 'ml-auto bg-indigo-300'}`}
          style={{ width: max ? `${100 * value / max}%` : 0 }} />
      </div>}
    </td>
  );
}

function RankBands({ report, locale }: Props) {
  const es = locale === 'es';
  const { bands } = report;
  const max = Math.max(...bands.map(b => b.value ?? 0));
  return (
    <figure className="flex flex-col border-t border-white/10 px-4 py-4 sm:px-5 lg:border-t-0 lg:border-l">
      <figcaption className="font-semibold text-white">
        {es ? 'Por puesto del rival' : 'By opponent rank'}
        <span className="mt-1 block text-xs font-normal text-slate-300">
          {es ? 'Goles y asistencias por 90 minutos' : 'Goals and assists per 90 minutes'}
        </span>
      </figcaption>
      {bands.some(b => b.count) ? (
        <ol className="my-4 grid flex-1 grid-rows-4 gap-2 tabular-nums">
          {bands.map(({ start, count, value }) => (
            <li key={start} className="grid grid-cols-[3.125rem_minmax(0,1fr)_3rem] items-center gap-2">
              <span className="text-sm font-semibold text-white">{start}–{start + 4}</span>
              <div>
                <div aria-hidden="true" className="h-2.5 overflow-hidden rounded-sm bg-white/10">
                  {value !== null && <div className="h-full rounded-sm bg-indigo-300" style={{ width: max ? `${100 * value / max}%` : 0 }} />}
                </div>
                <span className="mt-1 block text-xs text-slate-300">
                  {count} {es ? count === 1 ? 'partido' : 'partidos' : count === 1 ? 'match' : 'matches'}
                </span>
              </div>
              <span className="text-right font-semibold text-white">{performanceText('ga', value, locale)}</span>
            </li>
          ))}
        </ol>
      ) : <p className="my-5 flex-1 text-sm text-slate-300">{es
        ? 'No hay rivales con un puesto confirmado entre los 20 primeros.'
        : 'No opponents with a verified top-20 rank in this group.'}</p>}
      <p className="text-xs leading-relaxed text-slate-300">{es
        ? 'Se muestran los cuatro tramos de la UEFA y la FIFA, independientemente del límite elegido. Cada partido cuenta una sola vez.'
        : 'All four UEFA and FIFA rank bands are shown regardless of the cutoff. Each match counts once.'}</p>
      <Link href={es ? '/es/creacion-de-juego' : '/playmaking'} className={`${link} mt-3 self-start py-1`}>
        {es ? 'Explorar la creación de juego' : 'Explore playmaking'} <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </figure>
  );
}

export default function PerformanceComparison({ report, locale }: Props) {
  const es = locale === 'es';
  return (
    <section id="big-game-comparison" aria-labelledby="performance-title"
      className="mb-5 grid scroll-mt-20 overflow-hidden rounded-xl border border-white/10 bg-slate-950/50 lg:grid-cols-[1.55fr_1fr]">
      <div className="px-3 py-4 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <h2 id="performance-title" className="font-semibold text-white">
            {es ? 'Selección y resto de partidos' : 'Selected vs other matches'}
          </h2>
          <a className={link} href="#big-game-results">
            {es ? 'Ver partidos' : 'Match log'} <ArrowDown aria-hidden="true" className="size-3.5" />
          </a>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-slate-300">
          {report.otherCount
            ? es ? 'Comparamos los partidos seleccionados con el resto para el mismo equipo, período y búsqueda de rival.'
              : 'Other matches use the same team, period and opponent search, excluding the selection.'
            : es ? 'Sin otros partidos para comparar. Amplía los filtros.' : 'No other matches to compare. Try a broader filter.'}
        </p>
        <table className="mt-3 w-full table-fixed text-sm tabular-nums" aria-labelledby="performance-title">
          <thead>
            <tr className="text-xs">
              <th scope="col" className="pb-1.5 text-left text-teal-200">{es ? 'Selección' : 'Selected'} ({report.totals.appearances})</th>
              <th scope="col" className="w-[42%] font-normal text-slate-400 sm:w-[37%]">{es ? 'Estadística' : 'Stat'}</th>
              <th scope="col" className="pb-1.5 text-right text-indigo-200">{es ? 'Resto' : 'Other'} ({report.otherCount})</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {measures.map(([metric, enLabel, esLabel]) => (
              <tr key={metric}>
                <Result report={report} locale={locale} metric={metric} group="selected" />
                <th scope="row" className="px-1.5 text-center text-xs font-medium text-slate-200 sm:text-sm">{es ? esLabel : enLabel}</th>
                <Result report={report} locale={locale} metric={metric} group="other" />
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-xs leading-relaxed text-slate-300">{es
          ? 'Las fracciones indican partidos con datos. Cada tasa usa solo los minutos registrados para esa estadística. Un guion indica que no hay datos suficientes.'
          : 'Fractions show matches covered. Each rate uses only minutes with that stat recorded. A dash means insufficient data.'}</p>
      </div>
      <RankBands report={report} locale={locale} />
    </section>
  );
}
