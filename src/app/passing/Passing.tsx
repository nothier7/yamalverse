import Link from 'next/link';
import { analysis } from '../lib/reportLinks';
import { chemistryArchive } from '../lib/chemistryData';
import { passingCombinationHref } from '../lib/chemistry';
import { copy as combinations } from '../chemistry/labels';
import ReportSelection from '../components/ReportSelection';
import RatingBadge from '../components/RatingBadge';
import TeamCrest from '../components/TeamCrest';
import { teamName } from '../lib/footballNames';
import { gameDate, gameHref } from '../localizedGames/matchText';
import { languageTag, localizedPath, type SiteLanguage } from '../lib/siteLanguages';
import { passingHref, type PassingReport } from '../lib/passing';
import { context, percent } from '../shooting/labels';
import Balance from './Balance';
import { readPassing, type PassingProps } from './data';
import { labels, rate } from './labels';

function Overview({ report, locale }: { report: PassingReport; locale: SiteLanguage }) {
  const t = labels[locale];
  const { completion: c, rates, total, covered, games } = report;
  const line = c.games ? c.completed.toLocaleString(languageTag[locale]) + ' / ' + c.attempted.toLocaleString(languageTag[locale]) : '–';
  const values = [
    [t.completion, percent(c.accuracy, locale), line],
    [t.volume, rate(c.per90, locale), c.minutes.toLocaleString(languageTag[locale]) + ' min'],
    [t.passes + ' / 90', rate(rates?.passes, locale), covered ? total.passes + ' · ' + t[report.source] : '–'],
    [t.carries + ' / 90', rate(rates?.carries, locale), covered ? total.carries + ' · ' + t[report.source] : '–'],
  ];
  return (
    <section className="mt-5">
      <p className="mb-3 text-sm font-medium text-slate-200">{context(report, locale)} · <span className="whitespace-nowrap">{games} {games === 1 ? t.game : t.games}</span></p>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        {values.map(([label, value, note], i) => (
          <div key={label} className="flex flex-col rounded-xl border border-white/10 bg-slate-950/50 p-3 sm:p-4">
            <dt className="flex-1 text-balance text-sm font-medium text-slate-200">{label}</dt>
            <dd className={'my-1 text-3xl font-semibold tracking-tight ' + (i === 2 ? 'text-teal-200' : i === 3 ? 'text-indigo-200' : '')}>{value}</dd>
            <dd className="text-xs text-slate-300">{note}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-xs text-slate-300">{t.coverage}: {c.games}/{games} · {t[report.source]}: {covered}/{games}</p>
    </section>
  );
}

function Breakdown({ report, locale }: { report: PassingReport; locale: SiteLanguage }) {
  const t = labels[locale];
  const { series, filters, best } = report;
  const pane = 'min-w-0 rounded-xl border border-white/10 bg-slate-950/50 p-4 sm:p-5';
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className={pane}>
        <h2 className="text-lg font-semibold">{t.period}</h2>
        <p className="mt-1 text-xs text-slate-300">{t.definition}</p>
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
        <h2 className="text-lg font-semibold">{t.best}</h2>
        <p className="mt-1 text-xs text-slate-300">{t[report.source]} · {t.totals}</p>
        <ol className="mt-2 divide-y divide-white/10">
          {best.map(({ row, passes, carries }) => (
            <li key={row.id}>
              <Link href={gameHref(row.id, locale)} prefetch={false}
                className="-mx-2 flex items-center gap-2 rounded-lg px-2 py-3 text-sm hover:bg-white/5">
                {row.opponent && <TeamCrest team={row.opponent} size={23} />}
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-medium">{teamName(row.opponent, locale)}</span>
                  <span className="text-xs text-slate-300">{gameDate(row.date, locale, true)}</span>
                </span>
                <span className="flex flex-col text-right text-xs">
                  <strong className="text-teal-200">{passes} {passes === 1 ? t.pass : t.passCount}</strong>
                  <span className="text-indigo-200">{carries} {carries === 1 ? t.carry : t.carryCount}</span>
                </span>
                <RatingBadge rating={row.rating} locale={locale} />
              </Link>
            </li>
          ))}
        </ol>
        {!best.length && <p className="mt-4 text-sm text-slate-300">{t.empty}</p>}
      </section>
    </div>
  );
}

export default async function Passing({ searchParams, locale }: PassingProps & { locale: SiteLanguage }) {
  const report = await readPassing(searchParams);
  const t = labels[locale];
  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-5 tabular-nums text-white sm:px-6 sm:pt-8">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-4xl">
        {t.pageTitle}
      </h1>
      {report ? <>
        <ReportSelection report={report} locale={locale} href={filters => passingHref(locale, filters)} />
        <Overview report={report} locale={locale} />
        <Balance report={report} locale={locale} />
        <Breakdown report={report} locale={locale} />
        <p className="mt-5 text-sm leading-6 text-slate-300">
          <a href="https://pitchapi.dev/docs/metrics" className="font-semibold text-indigo-200 hover:underline">PitchAPI</a> {t.note}
        </p>
      </> : <p className="my-6">{t.unavailable}</p>}
      <nav className="mt-6 flex flex-wrap gap-5 text-sm font-medium text-indigo-200">
        <Link href={localizedPath(analysis.lines.path, locale) ?? analysis.lines.path}>{analysis.lines[locale]} →</Link>
        <Link href={passingCombinationHref(chemistryArchive, locale, report?.filters)}>{combinations[locale].report} →</Link>
        <Link href={localizedPath('/playmaking', locale) ?? '/playmaking'}>{t.playmaking} →</Link>
        <Link href={localizedPath('/shooting', locale) ?? '/shooting'}>{t.shooting} →</Link>
        <Link href={localizedPath('/coverage', locale) ?? '/coverage'}>{t.sources} →</Link>
      </nav>
    </main>
  );
}
