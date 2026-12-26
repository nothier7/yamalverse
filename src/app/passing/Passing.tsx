import Link from 'next/link';
import ReportSelection from '../components/ReportSelection';
import RatingBadge from '../components/RatingBadge';
import TeamCrest from '../components/TeamCrest';
import { dateEs, teamEs, type Locale } from '../lib/locale';
import { formatMatchDate } from '../lib/matchSummary';
import { passingHref, type PassingReport } from '../lib/passing';
import { context, percent } from '../shooting/labels';
import Balance from './Balance';
import { readPassing, type PassingProps } from './data';
import { labels, rate } from './labels';

function Overview({ report, locale }: { report: PassingReport; locale: Locale }) {
  const t = labels[locale];
  const { completion: c, rates, total, covered, games } = report;
  const line = c.games ? c.completed.toLocaleString(locale) + ' / ' + c.attempted.toLocaleString(locale) : '–';
  const values = [
    [t.completion, percent(c.accuracy, locale), line],
    [t.volume, rate(c.per90, locale), c.minutes.toLocaleString(locale) + ' min'],
    [t.passes + ' / 90', rate(rates?.passes, locale), covered ? total.passes + ' · ' + t[report.source] : '–'],
    [t.carries + ' / 90', rate(rates?.carries, locale), covered ? total.carries + ' · ' + t[report.source] : '–'],
  ];
  return (
    <section className="mt-5">
      <p className="mb-3 text-sm font-medium text-slate-200">{context(report, locale)} · <span className="whitespace-nowrap">{games} {t.games}</span></p>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        {values.map(([label, value, note], i) => (
          <div key={label} className="flex flex-col rounded-xl border border-white/10 bg-slate-950/50 p-3 sm:p-4">
            <dt className="flex-1 text-balance text-sm font-medium text-slate-200">{label}</dt>
            <dd className={'my-1 text-3xl font-semibold tracking-tight ' + (i === 2 ? 'text-teal-200' : i === 3 ? 'text-indigo-200' : '')}>{value}</dd>
            <dd className="text-xs text-slate-300">{note}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-xs text-slate-300">{locale === 'es' ? 'Pases con datos' : 'Passing coverage'}: {c.games}/{games} · {t[report.source]}: {covered}/{games}</p>
    </section>
  );
}

function Breakdown({ report, locale }: { report: PassingReport; locale: Locale }) {
  const es = locale === 'es';
  const t = labels[locale];
  const { series, filters, best } = report;
  const pane = 'min-w-0 rounded-xl border border-white/10 bg-slate-950/50 p-4 sm:p-5';
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className={pane}>
        <h2 className="text-lg font-semibold">{es ? 'Precisión por período' : 'Pass accuracy by period'}</h2>
        <p className="mt-1 text-xs text-slate-300">{es ? 'Pases completados entre pases intentados.' : 'Completed passes divided by attempts.'}</p>
        {series.map(p => (
          <Link key={p.id} scroll={false} prefetch={false} aria-current={p.id === filters.period ? 'true' : undefined}
            href={passingHref(locale, { ...filters, scope: p.scope, competition: filters.competition, period: p.id === filters.period ? null : p.id })}
            className="-mx-2 flex min-h-11 items-center gap-2 rounded-md px-2 text-sm hover:bg-white/10 aria-current:bg-indigo-400/15">
            <TeamCrest team={p.scope === 'Club' ? 'Barcelona' : 'Spain'} size={18} />
            <span className="w-16">{p.label}</span>
            <span className="h-1.5 flex-1 rounded-full bg-slate-800"><span className="block h-full rounded-full bg-sky-300" style={{ width: (p.accuracy ?? 0) + '%' }} /></span>
            <strong className="w-14 text-right">{percent(p.accuracy, locale)}</strong>
          </Link>
        ))}
      </section>
      <section className={pane}>
        <h2 className="text-lg font-semibold">{es ? 'Más pases progresivos' : 'Most progressive passes'}</h2>
        <p className="mt-1 text-xs text-slate-300">{t[report.source]} · {es ? 'Totales por partido' : 'Match totals'}</p>
        <ol className="mt-2 divide-y divide-white/10">
          {best.map(({ row, passes, carries }) => (
            <li key={row.id}>
              <Link href={(es ? '/es/partidos/' : '/matches/') + row.id} prefetch={false}
                className="-mx-2 flex items-center gap-2 rounded-lg px-2 py-3 text-sm hover:bg-white/5">
                {row.opponent && <TeamCrest team={row.opponent} size={23} />}
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-medium">{es ? teamEs(row.opponent) : row.opponent}</span>
                  <span className="text-xs text-slate-300">{es ? dateEs(row.date, 'full') : formatMatchDate(row.date, 'full')}</span>
                </span>
                <span className="flex flex-col text-right text-xs">
                  <strong className="text-teal-200">{passes} {es ? 'pases' : 'passes'}</strong>
                  <span className="text-indigo-200">{carries} {es ? 'conducciones' : 'carries'}</span>
                </span>
                <RatingBadge rating={row.rating} locale={locale} />
              </Link>
            </li>
          ))}
        </ol>
        {!best.length && <p className="mt-4 text-sm text-slate-300">{es ? 'Sin datos para esta selección.' : 'No data for this selection.'}</p>}
      </section>
    </div>
  );
}

export default async function Passing({ searchParams, locale }: PassingProps & { locale: Locale }) {
  const report = await readPassing(searchParams);
  const es = locale === 'es';
  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-5 tabular-nums text-white sm:px-6 sm:pt-8">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-4xl">
        {es ? 'Lamine Yamal: pases y progresión del balón' : 'Lamine Yamal passing & ball progression'}
      </h1>
      {report ? <>
        <ReportSelection report={report} locale={locale} href={filters => passingHref(locale, filters)} />
        <Overview report={report} locale={locale} />
        <Balance report={report} locale={locale} />
        <Breakdown report={report} locale={locale} />
        <p className="mt-5 text-sm leading-6 text-slate-300">
          <a href="https://pitchapi.dev/docs/metrics" className="font-semibold text-indigo-200 hover:underline">PitchAPI</a>
          {es ? ' y el archivo usan criterios distintos. Cambia la fuente para comparar pases y conducciones sin mezclar datos. La precisión usa todos los partidos con pases registrados.'
            : ' and the match archive use different definitions. Switch sources to compare progressive passes and carries without combining them. Pass accuracy uses all games with recorded passing totals.'}
        </p>
      </> : <p className="my-6">{es ? 'No hay datos de pases disponibles.' : 'Passing data is unavailable.'}</p>}
      <nav className="mt-6 flex flex-wrap gap-5 text-sm font-medium text-indigo-200">
        <Link href={es ? '/es/creacion-de-juego' : '/playmaking'}>{es ? 'Creación de juego' : 'Playmaking'} →</Link>
        <Link href={es ? '/es/remates' : '/shooting'}>{es ? 'Remates' : 'Shooting'} →</Link>
        <Link href={es ? '/es/metodologia' : '/methodology'}>{es ? 'Metodología' : 'Methodology'} →</Link>
      </nav>
    </main>
  );
}
