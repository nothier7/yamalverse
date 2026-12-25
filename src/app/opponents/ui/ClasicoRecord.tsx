import { ArrowUpRight } from 'lucide-react';
import { competitionEs, dateEs, type Locale } from '../../lib/locale';
import Link from 'next/link';
import RatingBadge from '../../components/RatingBadge';
import { clasicoAnalysis, clasicoMilestones } from '../../lib/clasico';
import type { HeadToHead } from '../../lib/headToHead';
import { formatMatchDate, matchHref } from '../../lib/matchSummary';
import { competitionLabel } from '../../lib/progression';

export function ClasicoComparison({ matches, locale }: Pick<HeadToHead, 'matches'> & { locale: Locale }) {
  const es = locale === 'es';
  const decimal = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const games = (count: number) => es ? (count === 1 ? 'partido' : 'partidos') : (count === 1 ? 'game' : 'games');
  const { league, finals, other } = clasicoAnalysis(matches);
  const left = league.totals;
  const right = finals.totals;
  const stats = [
    ['rate', es ? 'G+A por 90' : 'G+A per 90', left.per90, right.per90],
    ['count', es ? 'Goles' : 'Goals', left.goals, right.goals],
    ['count', es ? 'Asistencias' : 'Assists', left.assists, right.assists],
    ['count', es ? 'Minutos' : 'Minutes', left.minutes, right.minutes],
    ['rating', es ? 'Nota media' : 'Avg. rating', league.ratings.average, finals.ratings.average],
  ] as const;

  return (
    <section aria-label={es ? 'La Liga y finales' : 'La Liga versus finals'} className="min-w-0 self-start">
      <table className="w-full table-fixed text-center text-sm tabular-nums">
        <caption className="sr-only">{es ? 'Rendimiento en el Clásico por tipo de partido' : 'El Clásico performances by match type'}</caption>
        <thead>
          <tr>
            <th scope="col" className="text-left text-lg text-sky-200">La Liga</th>
            <td />
            <th scope="col" className="text-right text-lg text-amber-200">{es ? 'Finales' : 'Finals'}</th>
          </tr>
        </thead>
        <tbody>
          <tr className="text-slate-300">
            <td className="pb-3 text-left">{left.appearances} {games(left.appearances)}</td>
            <th scope="row"><span className="sr-only">{es ? 'Partidos' : 'Appearances'}</span></th>
            <td className="pb-3 text-right">{right.appearances} {games(right.appearances)}</td>
          </tr>
          {stats.map(([kind, name, a, b]) => {
            const rate = kind === 'rate';
            const max = Math.max(a ?? 0, b ?? 0);
            const cell = (value: number | null, side: 'left' | 'right') => {
              const first = side === 'left';
              const recorded = (first ? left : right).appearances > 0 && value !== null;
              return (
                <td className={`py-2 font-semibold ${first ? 'text-left' : 'text-right'} ${rate ? 'text-3xl' : 'text-base'}`}>
                  {recorded ? rate || kind === 'rating' ? decimal.format(value) : value : '–'}
                  {recorded && max > 0 && a !== null && b !== null && (
                    <div aria-hidden="true" className={`mt-1 flex rounded-sm bg-white/10 ${first ? 'justify-end' : ''} ${rate ? 'h-2' : 'h-1'}`}>
                      <span className={`rounded-sm ${first ? 'bg-sky-300' : 'bg-amber-200'}`} style={{ width: value * 100 / max + '%' }} />
                    </div>
                  )}
                </td>
              );
            };
            return <tr key={name} className="border-t border-white/10">
              {cell(a, 'left')}
              <th scope="row" className="text-xs font-medium text-slate-200 sm:text-sm">{name}</th>
              {cell(b, 'right')}
            </tr>;
          })}
        </tbody>
      </table>
      <p className="mt-1 text-xs text-slate-300">
        {es ? 'Con nota' : 'Rated'}: {league.ratings.count}/{left.appearances} {es ? 'en' : 'in'} La Liga · {finals.ratings.count}/{right.appearances} {es ? 'en finales' : 'in finals'}
        {other > 0 && (es ? ' · Otros partidos excluidos: ' + other : ' · ' + other + ' other appearances excluded')}
      </p>
      <Link href="/insights/el-clasico" className="group mt-4 flex items-center justify-between gap-3 border-t border-white/15 pt-3 text-sm font-semibold text-indigo-200 hover:underline">
        {es ? '¿Rinde mejor Yamal en las finales del Clásico? (en inglés)' : 'Does Yamal perform better in Clásico finals?'}
        <ArrowUpRight aria-hidden="true" className="size-5 shrink-0 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" />
      </Link>
    </section>
  );
}

export function ClasicoMilestones({ report, locale }: { report: HeadToHead; locale: Locale }) {
  const es = locale === 'es';
  return (
    <section className="self-start">
      <h2 className="pb-3 text-lg font-semibold">{es ? 'Hitos en el Clásico' : 'Clásico milestones'}</h2>
      <ul className="divide-y divide-white/10 border-y border-white/10">
        {clasicoMilestones(report, locale).map(({ label, match }) => (
          <li key={label + match.id}>
            <Link href={es ? '/es/partidos/' + match.id : matchHref(match.id)} prefetch={false}
              className="flex items-center gap-3 py-3 transition-colors hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-indigo-300">
              <RatingBadge locale={locale} rating={match.rating} />
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{label}</span>
                <span className="block text-xs text-slate-300">
                  <time dateTime={match.date}>{es ? dateEs(match.date, 'full') : formatMatchDate(match.date, 'full')}</time>
                  {match.competition && ' · ' + (es ? competitionEs(match.competition) : competitionLabel(match.competition))}
                </span>
              </span>
              <span className="ms-auto shrink-0 text-sm font-semibold tabular-nums">{match.result_score ?? '–'}</span>
              <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-indigo-200" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
