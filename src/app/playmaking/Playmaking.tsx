import { versionedChart } from '../lib/chartCache';
import { chanceCreationPath } from '../lib/chanceCreation';
import { expectedHref } from '../lib/expectedReport';
import Link from 'next/link';
import { analysis } from '../lib/reportLinks';
import TeamCrest from '../components/TeamCrest';
import { shareUrl } from '../lib/engagement';
import { chartHref, playHref, playParams, playPath, type PlayReport } from '../lib/playmaking';
import { languageTag, localizedPath, type SiteLanguage } from '../lib/siteLanguages';
import { readReport, type PlayProps } from './data';
import { context, covered, definitions, display, labels } from './labels';
import PlayActions from './PlayActions';
import Breakdown from './Breakdown';

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300';
const tab = 'flex min-h-10 items-center justify-center gap-1.5 rounded-md px-2.5 text-sm font-medium text-slate-300 hover:bg-white/10 aria-current:bg-slate-700 aria-current:text-white ' + focus;

function Overview({ report, locale }: { report: PlayReport; locale: SiteLanguage }) {
  const { filters, line, accuracy } = report;
  const { stat, mode } = filters;
  const names = labels[locale];
  const other = mode === 'per90' ? 'total' : 'per90';
  const url = shareUrl(playPath(locale), playParams(filters));
  return (
    <>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <nav aria-label={names.team} className="flex items-center rounded-lg bg-slate-950/60 p-1">
          {(['all', 'Club', 'International'] as const).map(scope => (
            <Link key={scope} prefetch={false} scroll={false} className={tab}
              aria-current={filters.scope === scope ? 'true' : undefined}
              href={playHref(locale, { ...filters, scope, period: null })}>
              {scope !== 'all' && <TeamCrest team={scope === 'Club' ? 'Barcelona' : 'Spain'} size={19} className="max-[375px]:hidden" />}
              {names[scope]}
            </Link>
          ))}
        </nav>
        <nav aria-label={names.view} className="flex rounded-lg bg-slate-950/60 p-1">
          {(['per90', 'total'] as const).map(value => <Link key={value} prefetch={false} scroll={false}
            className={tab} aria-current={mode === value ? 'true' : undefined}
            href={playHref(locale, { ...filters, mode: value })}>{names[value]}</Link>)}
        </nav>
      </div>
      <p className="mt-4 flex flex-wrap items-baseline gap-x-2 text-sm text-slate-200">
        <strong>{context(report, locale)}</strong> · {report.games} {report.games === 1 ? names.match : names.matches}
      </p>
      <nav aria-label={names.stat} className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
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
            <span className="mt-2 text-xs text-slate-300 tabular-nums">{covered(metric, mode)} {metric.games === 1 ? names.match : names.matches}</span>
          </Link>
        ))}
      </nav>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="max-w-xl text-sm leading-5 text-slate-300">
          <p><strong className="text-white">{names[stat]}.</strong> {definitions[locale][stat]}</p>
          {(stat === 'key-passes' || stat === 'assists') && (
            <Link prefetch={false} className={'mt-1 inline-block py-1 font-medium text-indigo-200 hover:underline ' + focus}
              href={chanceCreationPath(locale, {
                view: stat === 'assists' ? 'assists' : 'partners', keeper: '', minimum: 5,
                team: filters.scope === 'Club' ? 'club' : filters.scope === 'International' ? 'spain' : 'all',
                period: filters.period?.split(':')[1]?.replace('/', '-') ?? 'all',
                competition: 'all', sort: stat === 'assists' ? 'goals' : 'unconverted', player: '',
              })}>{analysis.chances[locale]} →</Link>
          )}
          {stat === 'crosses' && accuracy && accuracy.attempts > 0 && (
            <p className="mt-1 text-teal-200">
              {accuracy.completed}/{accuracy.attempts} · {Math.round(100 * accuracy.completed / accuracy.attempts)}% ({accuracy.matches} {accuracy.matches === 1 ? names.match : names.matches})
            </p>
          )}
          <p className="mt-1 text-xs">
            {mode === 'per90' && <>{line.minutes.toLocaleString(languageTag[locale])} {names.minutes} · </>}
            {names.dash}
          </p>
          {line.count > 0 && line.count < report.games && (
            <p className="mt-1 text-xs">{names.partial}</p>
          )}
        </div>
        <PlayActions key={url} url={url} image={versionedChart(chartHref(locale, filters), report)} locale={locale} />
      </div>
    </>
  );
}

export default async function Playmaking({ locale, searchParams }: PlayProps & { locale: SiteLanguage }) {
  const report = await readReport(searchParams);
  const names = labels[locale];
  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-5 text-white sm:px-6 sm:pt-8">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-4xl">
        {names.pageTitle}
      </h1>
      {!report ? <p className="mt-4 text-slate-200" role="alert">
        {names.unavailable}
      </p> : (
        <>
          <Overview report={report} locale={locale} />
          <Breakdown report={report} locale={locale} />
        </>
      )}
      <p className="mt-5 text-sm leading-6 text-slate-300">
        {names.note}
      </p>
      <nav aria-label={names.related} className="mt-2 flex flex-wrap gap-x-5 text-sm font-medium text-indigo-200">
        {report && <Link className={'py-2 hover:underline ' + focus} href={expectedHref(locale, { ...report.filters, competition: '', stat: 'xa' })}>xA →</Link>}
        <Link href={localizedPath('/attacking-threat', locale) ?? '/attacking-threat'} className={'py-2 hover:underline ' + focus}>{analysis.threat[locale]} →</Link>
        <Link href={localizedPath('/coverage', locale) ?? '/coverage'} className={'py-2 hover:underline ' + focus}>{names.sources} →</Link>
        <Link href={localizedPath('/big-games', locale) ?? '/big-games'} className={'py-2 hover:underline ' + focus}>{names.bigGames} →</Link>
        <Link href={localizedPath('/matches', locale) ?? '/matches'} className={'py-2 hover:underline ' + focus}>{names.archive} →</Link>
      </nav>
    </main>
  );
}
