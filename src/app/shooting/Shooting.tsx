import Link from 'next/link';
import ReportSelection from '../components/ReportSelection';
import { shareUrl } from '../lib/engagement';
import type { Locale } from '../lib/locale';
import { chartHref, shootingHref, shootingParams, type ShootingReport } from '../lib/shooting';
import PlayActions from '../playmaking/PlayActions';
import Breakdown from './Breakdown';
import { readShooting, type ShootingProps } from './data';
import { context, decimal, labels, percent, shotLine } from './labels';
import Trend from './Trend';

type Props = { report: ShootingReport; locale: Locale };
const focus = 'focus-visible:outline-2 focus-visible:outline-indigo-300';

function Overview({ report, locale }: Props) {
  const { summary, filters } = report;
  const { games, nonPenalty, penaltyGames, expected } = summary;
  const es = locale === 'es';
  const names = labels[locale];
  const gamesText = games + ' ' + (games === 1 ? names.game : names.games);
  const covered = (count: number) => count + '/' + gamesText;
  return (
    <section className="mt-5" aria-label={es ? 'Resumen' : 'Summary'}>
      <p className="mb-3 text-sm font-medium text-slate-200">{context(report, locale)} · {gamesText}</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        {(['conversion', 'accuracy'] as const).map(stat => {
          const line = summary[stat];
          return (
            <Link key={stat} href={shootingHref(locale, { ...filters, stat })} prefetch={false} scroll={false}
              aria-current={filters.stat === stat ? 'true' : undefined}
              className={'flex flex-col rounded-xl border border-white/10 bg-slate-950/50 p-3 text-slate-200 hover:bg-white/10 sm:p-4 '
                + (stat === 'conversion' ? 'aria-current:border-teal-300 aria-current:bg-teal-300/10 ' : 'aria-current:border-indigo-300 aria-current:bg-indigo-300/10 ') + focus}>
              <span className="flex-1 text-sm font-medium">{names[stat]}</span>
              <strong className="my-1 text-3xl font-semibold tracking-tight text-white">{percent(line.rate, locale)}</strong>
              <span className="text-xs text-slate-300">{line.games ? shotLine(locale, stat, line) : covered(0)}</span>
              {line.games > 0 && line.games < games && <span className="text-xs text-slate-300">{covered(line.games)}</span>}
            </Link>
          );
        })}
        <div className="flex flex-col rounded-xl border border-white/10 bg-slate-950/50 p-3 sm:p-4">
          <span className="flex-1 text-sm font-medium text-slate-200">{names.nonPenalty}</span>
          <strong className="my-1 text-3xl font-semibold tracking-tight">{nonPenalty ?? '–'}</strong>
          <span className="text-xs text-slate-300">{covered(penaltyGames)}</span>
        </div>
        <div className="flex flex-col rounded-xl border border-white/10 bg-slate-950/50 p-3 sm:p-4">
          <span className="flex-1 text-sm font-medium text-slate-200">{names.goals} − xG</span>
          <strong className="my-1 text-3xl font-semibold tracking-tight">{expected ? decimal(expected.difference, locale, true) : '–'}</strong>
          <span className="text-xs text-slate-300">{covered(expected?.games ?? 0)}</span>
        </div>
      </div>
      {expected && <p className="mt-3 text-sm text-slate-300">
        {es ? 'En los partidos con xG disponibles: ' : 'In games with recorded xG: '}
        <strong className="font-semibold text-white">{names.goals}: {expected.goals} · {decimal(expected.xg, locale)} xG.</strong>
        {expected.games < games && (es ? ' Se excluyen los datos sin confirmar.' : ' Unconfirmed values excluded.')}
      </p>}
    </section>
  );
}

export default async function Shooting({ locale, searchParams }: ShootingProps & { locale: Locale }) {
  const report = await readShooting(searchParams);
  const es = locale === 'es';
  const names = labels[locale];
  const url = report && shareUrl(es ? '/es/remates' : '/shooting', shootingParams(report.filters));
  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-5 text-white sm:px-6 sm:pt-8">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-4xl">
        {es ? 'Lamine Yamal: remates y definición' : 'Lamine Yamal shooting & finishing'}
      </h1>
      {report && url && report.summary.games > 0 ? (
        <>
          <ReportSelection report={report} locale={locale} href={filters => shootingHref(locale, { ...report.filters, ...filters })} />
          <Overview report={report} locale={locale} />
          <section aria-labelledby="shooting-trend" className="my-5 rounded-xl border border-white/10 bg-slate-950/50 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="shooting-trend" className="text-lg font-semibold tracking-tight">
                {names[report.filters.stat]} · {names.trend}
              </h2>
              <PlayActions key={url} url={url} image={chartHref(locale, report.filters)} filename="lamine-yamal-shooting.png" locale={locale} />
            </div>
            <Trend key={url} locale={locale} points={report.trend} stat={report.filters.stat} />
            <p className="mt-3 text-xs leading-5 text-slate-300">{es
              ? 'Selecciona Conversión o Precisión para cambiar el gráfico. Cada punto usa los remates de diez partidos consecutivos. Un guion indica que faltan datos o no hubo remates.'
              : 'Select Conversion or Shot accuracy to change the chart. Each point uses shots across ten consecutive appearances. A dash means missing data or no shots.'}</p>
          </section>
          <Breakdown report={report} locale={locale} />
        </>
      ) : <p className="my-6">{es ? 'No hay datos de remates disponibles.' : 'Shooting data is unavailable.'}</p>}
      <nav className="mt-6 flex flex-wrap gap-5 text-sm font-medium text-indigo-200">
        <Link className={'hover:underline ' + focus} href={es ? '/es/pases' : '/passing'}>{es ? 'Pases' : 'Passing'} →</Link>
        <Link className={'hover:underline ' + focus} href={es ? '/es/creacion-de-juego' : '/playmaking'}>{es ? 'Creación de juego' : 'Playmaking'} →</Link>
        <Link className={'hover:underline ' + focus} href={es ? '/es/faltas-recibidas' : '/fouls-drawn'}>{es ? 'Faltas recibidas' : 'Fouls drawn'} →</Link>
        <Link className={'hover:underline ' + focus} href={es ? '/es/metodologia' : '/methodology'}>{es ? 'Metodología' : 'Methodology'} →</Link>
      </nav>
    </main>
  );
}
