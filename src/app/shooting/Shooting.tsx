import { versionedChart } from '../lib/chartCache';
import Link from 'next/link';
import { analysis } from '../lib/reportLinks';
import ReportSelection from '../components/ReportSelection';
import { expectedHref } from '../lib/expectedReport';
import { shareUrl } from '../lib/engagement';
import { localizedPath, type SiteLanguage } from '../lib/siteLanguages';
import { copy } from './copy';
import { chartHref, shootingHref, shootingParams, type ShootingReport } from '../lib/shooting';
import PlayActions from '../playmaking/PlayActions';
import Breakdown from './Breakdown';
import { readShooting, type ShootingProps } from './data';
import { context, decimal, labels, percent, shotLine } from './labels';
import Trend from './Trend';

type Props = { report: ShootingReport; locale: SiteLanguage };
const focus = 'focus-visible:outline-2 focus-visible:outline-indigo-300';

function Overview({ report, locale }: Props) {
  const { summary, filters } = report;
  const { games, nonPenalty, penaltyGames, expected } = summary;
  const t = copy[locale];
  const names = labels[locale];
  const gamesText = games + ' ' + (games === 1 ? names.game : names.games);
  const covered = (count: number) => count + '/' + gamesText;
  return (
    <section className="mt-5" aria-label={t.summary}>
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
          <span className="flex-1 text-sm font-medium text-slate-200">{names.goals} − xG (FotMob)</span>
          <strong className="my-1 text-3xl font-semibold tracking-tight">{expected ? decimal(expected.difference, locale, true) : '–'}</strong>
          <span className="text-xs text-slate-300">{covered(expected?.games ?? 0)}</span>
        </div>
      </div>
      {expected && <p className="mt-3 text-sm text-slate-300">
        {t.recorded}{' '}
        <strong className="font-semibold text-white">{names.goals}: {expected.goals} · {decimal(expected.xg, locale)} xG.</strong>
        {expected.games < games && ' ' + t.excluded}{' '}
        <Link href={expectedHref(locale, { ...filters, stat: 'xg' })} className="font-medium text-indigo-200 hover:underline">xG · npxG · xA →</Link>
      </p>}
    </section>
  );
}

export default async function Shooting({ locale, searchParams }: ShootingProps & { locale: SiteLanguage }) {
  const report = await readShooting(searchParams);
  const t = copy[locale];
  const names = labels[locale];
  const url = report && shareUrl(localizedPath('/shooting', locale) ?? '/shooting', shootingParams(report.filters));
  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-5 text-white sm:px-6 sm:pt-8">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-4xl">
        {t.title}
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
              <PlayActions key={url} url={url} image={versionedChart(chartHref(locale, report.filters), report)} filename="lamine-yamal-shooting.png" locale={locale} />
            </div>
            <Trend key={url} locale={locale} points={report.trend} stat={report.filters.stat} />
            <p className="mt-3 text-xs leading-5 text-slate-300">{t.guide}</p>
          </section>
          <Breakdown report={report} locale={locale} />
        </>
      ) : <p className="my-6">{t.empty}</p>}
      <nav className="mt-6 flex flex-wrap gap-5 text-sm font-medium text-indigo-200">
        {[
          [analysis.finishing.path, analysis.finishing[locale]], [analysis.threat.path, analysis.threat[locale]],
          [analysis.map.path, analysis.map[locale]], [analysis.keepers.path, analysis.keepers[locale]],
          [analysis.evolution.path, analysis.evolution[locale]],
          ['/passing', t.passing], ['/playmaking', t.playmaking], ['/fouls-drawn', t.fouls],
          ['/coverage', t.coverage], ['/methodology', locale === 'es' ? 'Metodología' : 'Methodology'],
        ].map(([path, name]) => {
          const href = localizedPath(path, locale);
          return href && <Link key={path} className={'hover:underline ' + focus} href={href}>{name} →</Link>;
        })}
      </nav>
    </main>
  );
}
