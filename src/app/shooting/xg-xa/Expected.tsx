import { versionedChart } from '../../lib/chartCache';
import Link from 'next/link';
import ReportSelection from '../../components/ReportSelection';
import TeamCrest from '../../components/TeamCrest';
import { expectedHref, expectedImage, expectedParams, metricName, metrics, reportPath, type ExpectedReport } from '../../lib/expectedReport';
import { coverageHref } from '../../lib/coverageDashboard';
import { shareUrl } from '../../lib/engagement';
import { teamName } from '../../lib/footballNames';
import { localizedPath, type SiteLanguage } from '../../lib/siteLanguages';
import { gameDate, gameHref } from '../../localizedGames/matchText';
import PlayActions from '../../playmaking/PlayActions';
import { context, decimal, labels } from '../labels';
import { observedName, sampleSize, text } from './labels';
import { readExpected, type Props } from './data';
import Curve from './Curve';

type Section = { report: ExpectedReport; locale: SiteLanguage };
const panel = 'min-w-0 rounded-xl border border-white/10 bg-slate-950/55 p-4 sm:p-5';
const link = 'font-medium text-indigo-200 hover:underline focus-visible:outline-2 focus-visible:outline-teal-200';

function History({ report, locale }: Section) {
  const { filters, points } = report;
  const t = text[locale];
  const name = observedName(filters.stat, locale);
  const metric = metricName[filters.stat];
  return (
    <div className="my-4 grid gap-4 lg:grid-cols-[1.1fr_1fr]">
      <section className={panel}>
        <h2 className="mb-3 font-semibold">{t.period}</h2>
        <table className="w-full table-fixed text-right text-xs sm:text-sm">
          <thead className="text-slate-300">
            <tr>
              <th scope="col" className="w-[33%] text-left font-normal">{t.period}</th>
              <th scope="col" className="pb-1 font-normal [overflow-wrap:anywhere]">{name}</th>
              <th scope="col" className="font-normal">{metric}</th>
              <th scope="col" className="w-1/5 font-normal" aria-label={t.difference}>+/−</th>
            </tr>
          </thead>
          <tbody>
            {report.series.map(period => {
              const { id, scope, totals } = period;
              return <tr key={id} className="border-t border-white/10 data-[selected=true]:bg-white/5" data-selected={filters.period === id}>
                <th scope="row" className="text-left font-normal">
                  <Link className={'flex flex-wrap items-center gap-x-1.5 py-2.5 ' + link} prefetch={false}
                    aria-current={filters.period === id ? 'true' : undefined}
                    href={expectedHref(locale, { ...filters, period: id, scope })}>
                    <TeamCrest team={scope === 'Club' ? 'Barcelona' : 'Spain'} size={16} />
                    {period.label}
                    <span className="w-full text-xs font-normal text-slate-300">{period.covered}/{period.games} {labels[locale][period.games === 1 ? 'game' : 'games']}</span>
                  </Link>
                </th>
                <td>{totals?.count ?? '–'}</td>
                <td>{totals ? decimal(totals.sum, locale) : '–'}</td>
                <td>{totals ? decimal(totals.difference, locale, true) : '–'}</td>
              </tr>;
            })}
          </tbody>
        </table>
      </section>
      {points.length > 0 && <section className={panel}>
        <h2 className="mb-3 font-semibold">{t.recent}</h2>
        {points.slice(-6).reverse().map(p =>
          <Link key={p.id} href={gameHref(p.id, locale)} prefetch={false}
            className="flex items-center gap-2 border-t border-white/10 py-3 text-sm hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-indigo-200 sm:gap-3">
            <TeamCrest team={p.opponent} size={22} />
            <span className="min-w-0 grow font-medium">{teamName(p.opponent, locale)}
              <span className="block text-xs font-normal text-slate-300">{gameDate(p.date, locale, true)}</span>
            </span>
            <span className="text-right text-xs text-teal-200">{name} · {p.observed}
              <span className="block text-amber-200">{metric} · {decimal(p.estimate, locale)}</span>
            </span>
          </Link>)}
      </section>}
    </div>
  );
}

function Comparison({ report, locale }: Section) {
  const { filters, points, totals } = report;
  const { stat } = filters;
  const t = text[locale];
  const url = shareUrl(localizedPath(reportPath, locale) ?? reportPath, expectedParams(filters));
  return <section className={'mt-4 grid grid-cols-1 items-center sm:grid-cols-[auto_1fr] ' + panel}>
    <nav aria-label={t.title} className="inline-flex justify-self-start rounded-lg bg-slate-950/80 p-1">
      {metrics.map(value => (
        <Link prefetch={false} key={value} href={expectedHref(locale, { ...filters, stat: value })} scroll={false}
          className="rounded-md px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-white/10 aria-current:bg-slate-700 aria-current:text-white"
          aria-current={value === stat ? 'true' : undefined}>{metricName[value]}</Link>
      ))}
    </nav>
    {totals && <div className="order-last mt-4 sm:order-none sm:mt-0 sm:justify-self-end">
      <PlayActions key={url} url={url} image={versionedChart(expectedImage(locale, filters), report)} filename={'lamine-yamal-' + stat + '.png'} locale={locale} />
    </div>}
    <div className="col-span-full min-w-0">
      <p className="mt-4 text-sm text-slate-300">{context(report, locale)} · {sampleSize(report, locale)}</p>
      {totals ? <>
        <dl className="mt-4 grid grid-cols-3 items-end gap-2 border-b border-white/10 pb-4 text-sm sm:max-w-xl sm:border-none">
          {[
            [observedName(stat, locale), String(totals.count), 'text-teal-200'],
            [metricName[stat], decimal(totals.sum, locale), 'text-amber-200'],
            [t.difference, decimal(totals.difference, locale, true), 'text-white'],
          ].map(([label, value, color]) => <div key={label} className={color}>
            <dt className="text-xs font-medium sm:text-sm">{label}</dt>
            <dd className="mt-1 text-xl font-semibold tracking-tight min-[380px]:text-2xl sm:text-4xl">{value}</dd>
          </div>)}
        </dl>
        <h2 className="mt-2 text-sm font-medium">{t.running}</h2>
        <Curve key={url} points={points} stat={stat} locale={locale} />
      </> : <p className="mt-4">{t.unavailable}</p>}
      <p className="mt-2 text-sm leading-6 text-slate-300">{t[stat]} {t.note}</p>
    </div>
  </section>;
}

export default async function Expected({ searchParams, locale }: Props & { locale: SiteLanguage }) {
  const report = await readExpected(searchParams);
  const t = text[locale];
  return <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-5 text-white tabular-nums sm:px-6 sm:pt-8">
    <h1 className="text-2xl font-semibold tracking-tight sm:text-4xl">
      <span className="mb-1 block text-sm font-medium tracking-normal text-teal-200">Lamine Yamal · xG &amp; xA</span>
      {t.title}
    </h1>
    {report ? <>
      <ReportSelection report={report} locale={locale} href={filters => expectedHref(locale, { ...report.filters, ...filters })}/>
      <Comparison report={report} locale={locale} />
      <History report={report} locale={locale} />
      <Link href={coverageHref(locale, report.filters)} className={'py-3 text-sm ' + link}>{t.coverage} →</Link>
    </> : <p role="alert" className="mt-5">{t.unavailable}</p>}
  </main>;
}
