import Link from 'next/link';
import TeamCrest from '../components/TeamCrest';
import { shareUrl } from '../lib/engagement';
import { chartHref, playHref, playParams, playPath, type PlayReport } from '../lib/playmaking';
import type { Locale } from '../lib/locale';
import { readReport, type PlayProps } from './data';
import { context, covered, definitions, display, labels } from './labels';
import PlayActions from './PlayActions';
import Breakdown from './Breakdown';

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300';
const tab = 'flex min-h-10 items-center justify-center gap-1.5 rounded-md px-2.5 text-sm font-medium text-slate-300 hover:bg-white/10 aria-current:bg-slate-700 aria-current:text-white ' + focus;

function Overview({ report, locale }: { report: PlayReport; locale: Locale }) {
  const es = locale === 'es';
  const { filters, line, accuracy } = report;
  const { stat, mode } = filters;
  const names = labels[locale];
  const other = mode === 'per90' ? 'total' : 'per90';
  const url = shareUrl(playPath(locale), playParams(filters));
  return (
    <>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <nav aria-label={es ? 'Equipo' : 'Team'} className="flex items-center rounded-lg bg-slate-950/60 p-1">
          {(['all', 'Club', 'International'] as const).map(scope => (
            <Link key={scope} prefetch={false} scroll={false} className={tab}
              aria-current={filters.scope === scope ? 'true' : undefined}
              href={playHref(locale, { ...filters, scope, period: null })}>
              {scope !== 'all' && <TeamCrest team={scope === 'Club' ? 'Barcelona' : 'Spain'} size={19} className="max-[375px]:hidden" />}
              {names[scope]}
            </Link>
          ))}
        </nav>
        <nav aria-label={es ? 'Vista' : 'Display'} className="flex rounded-lg bg-slate-950/60 p-1">
          {(['per90', 'total'] as const).map(value => <Link key={value} prefetch={false} scroll={false}
            className={tab} aria-current={mode === value ? 'true' : undefined}
            href={playHref(locale, { ...filters, mode: value })}>{names[value]}</Link>)}
        </nav>
      </div>
      <p className="mt-4 flex flex-wrap items-baseline gap-x-2 text-sm text-slate-200">
        <strong>{context(report, locale)}</strong> · {report.games} {names.matches}
      </p>
      <nav aria-label={es ? 'Estadística' : 'Statistic'} className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        {report.metrics.map(({ key, line: metric }) => (
          <Link prefetch={false} scroll={false} key={key} href={playHref(locale, { ...filters, stat: key })}
            aria-current={stat === key ? 'true' : undefined}
            className={`flex min-w-0 flex-col rounded-xl border border-white/10 bg-slate-950/50 p-3 hover:border-indigo-300/60 aria-current:border-indigo-300 aria-current:bg-indigo-400/15 sm:p-4 ${focus}`}>
            <span className="flex-1 text-sm font-medium leading-5 text-slate-200">{names[key]}</span>
            <span className="mt-2 flex flex-wrap items-baseline gap-x-2 text-xs text-slate-300 tabular-nums">
              <span className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                <span className="sr-only">{names[mode]}: </span>
                {display(metric, mode, locale)}
              </span>
              <span>{display(metric, other, locale)} {names[other].toLowerCase()}</span>
            </span>
            <span className="mt-2 text-xs text-slate-300 tabular-nums">{covered(metric, mode)} {names.matches}</span>
          </Link>
        ))}
      </nav>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="max-w-xl text-sm leading-5 text-slate-300">
          <p><strong className="text-white">{names[stat]}.</strong> {definitions[locale][stat]}</p>
          {stat === 'crosses' && accuracy && accuracy.attempts > 0 && (
            <p className="mt-1 text-teal-200">
              {accuracy.completed}/{accuracy.attempts} · {Math.round(100 * accuracy.completed / accuracy.attempts)}% ({accuracy.matches} {names.matches})
            </p>
          )}
          <p className="mt-1 text-xs">
            {mode === 'per90' && <>{line.minutes.toLocaleString(locale)} {es ? 'minutos con datos' : 'covered minutes'} · </>}
            {es ? 'Un guion indica que faltan datos.' : 'A dash means data is unavailable.'}
          </p>
          {line.count > 0 && line.count < report.games && (
            <p className="mt-1 text-xs">{es
              ? 'Los partidos con datos pueden no representar todo el período.'
              : 'Matches with data may not represent the full period.'}</p>
          )}
        </div>
        <PlayActions key={url} url={url} image={chartHref(locale, filters)} locale={locale} />
      </div>
    </>
  );
}

export default async function Playmaking({ locale, searchParams }: PlayProps & { locale: Locale }) {
  const report = await readReport(searchParams);
  const es = locale === 'es';
  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-5 text-white sm:px-6 sm:pt-8">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-4xl">
        {es ? 'Lamine Yamal: creación de juego' : 'Lamine Yamal playmaking'}
      </h1>
      {!report ? <p className="mt-4 text-slate-200" role="alert">
        {es ? 'No se pudieron cargar los partidos. Recarga la página.' : 'Couldn’t load matches. Refresh the page to try again.'}
      </p> : (
        <>
          <Overview report={report} locale={locale} />
          <Breakdown report={report} locale={locale} />
        </>
      )}
      <p className="mt-5 text-sm leading-6 text-slate-300">
        {es ? 'Los totales solo incluyen los partidos con datos para cada estadística. Las cifras por 90 usan los minutos de esos partidos, sin promediar las medias por temporada.'
          : 'Totals include only matches where the stat was recorded. Per 90 uses the minutes from those matches, not an average of season rates.'}
      </p>
      <nav aria-label={es ? 'Más estadísticas' : 'Related records'} className="mt-2 flex flex-wrap gap-x-5 text-sm font-medium text-indigo-200">
        <Link href={es ? '/es/metodologia#coverage' : '/methodology#coverage'} className={'py-2 hover:underline ' + focus}>{es ? 'Fuentes y cobertura' : 'Sources and coverage'} →</Link>
        <Link href={es ? '/es/grandes-partidos' : '/big-games'} className={'py-2 hover:underline ' + focus}>{es ? 'Grandes partidos' : 'Big games'} →</Link>
        <Link href={es ? '/es/partidos' : '/matches'} className={'py-2 hover:underline ' + focus}>{es ? 'Todos los partidos' : 'All matches'} →</Link>
      </nav>
    </main>
  );
}
