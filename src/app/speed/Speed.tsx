import { versionedChart } from '../lib/chartCache';
import Link from 'next/link';
import TeamCrest from '../components/TeamCrest';
import { shareUrl } from '../lib/engagement';
import { competitionName, teamName } from '../lib/footballNames';
import { localizedPath, type SiteLanguage } from '../lib/siteLanguages';
import { competitions, metrics, speedHref, speedImage, speedParams, type SpeedReport } from '../lib/speed';
import { gameDate, gameHref } from '../localizedGames/matchText';
import PlayActions from '../playmaking/PlayActions';
import { readSpeed, type SpeedProps } from './data';
import labels, { context, format } from './labels';
import Trace from './Trace';

type Panel = { report: SpeedReport; locale: SiteLanguage };
const selection = 'inline-flex items-center min-h-10 rounded-md px-3 text-sm font-medium text-slate-300 transition-colors hover:text-white hover:bg-white/5 aria-current:bg-indigo-300/15 aria-current:text-white';
const line = 'grid grid-cols-[minmax(0,1fr)_18%_20%_16%] items-center gap-1 text-right text-xs sm:text-sm sm:gap-3';
const link = 'font-medium text-sky-200 hover:underline';

function Summary({ report, locale }: Panel) {
  const { peak, filters, available, count } = report;
  const { metric, source } = filters;
  const t = labels[locale];
  const path = localizedPath('/speed', locale) ?? '/speed';
  const url = shareUrl(path, speedParams(filters));
  return <>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <nav aria-label={t.source} className="inline-flex gap-1 rounded-lg bg-slate-950/60 p-1">
        <Link scroll={false} prefetch={false} className={selection} aria-current={source === 'uefa'}
          href={speedHref(locale, { source: 'uefa', competition: null, period: null, metric })}>UEFA</Link>
        <Link scroll={false} prefetch={false} className={selection} aria-current={source === 'fifa'}
          href={speedHref(locale, { source: 'fifa', competition: null, period: null, metric })}>
          FIFA · {competitionName('FIFA World Cup', locale).replace(/^FIFA /, '')}
        </Link>
      </nav>
      <PlayActions key={url} locale={locale} image={versionedChart(speedImage(locale, filters, true), report)} url={url} filename={'lamine-yamal-' + source + '-' + metric + '.png'} />
    </div>
    {source === 'uefa' && <nav className="mt-3 -ml-2 flex flex-wrap gap-1" aria-label={t.competition}>
      {[null, ...available].map(key => <Link key={key ?? 'all'} scroll={false} prefetch={false}
        className={selection} aria-current={key === filters.competition}
        href={speedHref(locale, { source, metric, competition: key, period: null })}>
        {key ? competitionName(competitions[key], locale) : t.all}
      </Link>)}
    </nav>}
    <section className="mt-3 rounded-2xl border border-white/10 bg-slate-950/55 px-4 py-4 sm:px-6 sm:py-5" aria-label={t.trend}>
      <div className="flex flex-wrap items-center justify-between gap-5">
        <div>
          <div className="text-sm font-semibold text-amber-200">{t.speed} · {context(report, locale)}</div>
          <p className="my-2 font-semibold leading-none tracking-tighter">
            <span className="text-6xl sm:text-7xl">{format(peak.speed, locale)}</span>
            <span className="ml-2 text-2xl text-slate-300">km/h</span>
          </p>
          <Link href={gameHref(peak.id, locale)} className="inline-flex items-center gap-2 text-sm hover:underline">
            <TeamCrest team={peak.opponent} size={20} />vs {teamName(peak.opponent, locale)} · {gameDate(peak.date, locale, true)} ↗
          </Link>
        </div>
        <dl className="flex flex-wrap gap-5 text-slate-300 sm:gap-8">
          <div><dt className="text-xs">{t.matches}</dt><dd className="text-2xl font-semibold text-white">{count}</dd></div>
          <div><dt className="text-xs">km · {t.perGame}</dt><dd className="text-2xl font-semibold text-white">{format(report.distance, locale, 2)}</dd></div>
          <div><dt className="text-xs">{t.sprints} · {t.perGame}</dt><dd className="text-2xl font-semibold text-white">{format(report.sprints, locale)}</dd></div>
        </dl>
      </div>
      <nav aria-label={t.metric} className="mt-4 flex flex-wrap gap-1 border-t border-white/10 pt-3">
        {metrics.map(key => <Link key={key} scroll={false} prefetch={false} className={selection}
          aria-current={key === metric} href={speedHref(locale, { ...filters, metric: key })}>{t[key]}</Link>)}
      </nav>
      <Trace key={url} games={report.games} metric={metric} locale={locale} />
    </section>
  </>;
}

function Periods({ report, locale }: Panel) {
  const { periods, filters, bySeason } = report;
  const t = labels[locale];
  if (periods.length < 2) return null;
  return <section className="mt-8">
    <div className="flex items-baseline justify-between gap-2">
      <h2 className="text-xl font-semibold">{bySeason ? t.seasons : t.years}</h2>
      {filters.period && <Link prefetch={false} scroll={false} className={link} href={speedHref(locale, { ...filters, period: null })}>
        {t.more}
      </Link>}
    </div>
    <div className={line + ' mt-3 pb-2 text-slate-300'}>
      <span className="text-left">{t.period}</span><span>km/h · max</span><span>km · {t.perGame}</span><span>{t.sprints} · {t.perGame}</span>
    </div>
    {periods.map(p => <Link key={p.key} scroll={false} prefetch={false} aria-current={p.key === filters.period}
      href={speedHref(locale, { ...filters, period: filters.period === p.key ? null : p.key })}
      className={line + ' min-h-14 border-t border-white/10 py-2 font-medium transition-colors hover:bg-white/5 aria-current:bg-indigo-400/15'}>
      <span className="flex flex-wrap items-center gap-x-2 text-left">
        <span className="text-sm font-semibold text-sky-200">{p.key.replace('-', '/')}</span>
        <span className="text-xs text-slate-300">({p.count})</span>
      </span>
      <span>{format(p.peak.speed, locale)}</span>
      <span>{format(p.distance, locale, 2)}</span><span>{format(p.sprints, locale)}</span>
    </Link>)}
  </section>;
}

function Ranking({ report, locale }: Panel) {
  const { ranked, filters } = report;
  const t = labels[locale];
  function row(g: (typeof ranked)[number]) {
    return <li className="border-t border-white/10" key={g.id}>
      <Link className={line + ' min-h-16 py-2 hover:bg-white/5'} prefetch={false} href={gameHref(g.id, locale)}>
        <span className="flex min-w-0 items-center gap-2 text-left">
          <TeamCrest team={g.opponent} size={24} />
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">{teamName(g.opponent, locale)}</span>
            <span className="text-xs text-slate-300">{gameDate(g.date, locale)} {g.date.slice(0, 4)} · {g.minutes ?? '–'}′</span>
          </span>
        </span>
        {metrics.map(metric => <span key={metric} className={filters.metric === metric ? 'font-bold text-sky-200' : 'text-slate-200'}>
          {format(g[metric], locale, metric === 'sprints' ? 0 : metric === 'distance' ? 2 : 1)}
        </span>)}
      </Link>
    </li>;
  }
  return <section className="mt-7">
    <h2 className="text-xl font-semibold">{t.history} · {t[filters.metric]}</h2>
    <div className={line + ' mt-3 pb-2 text-slate-300'}>
      <span className="text-left">{t.match}</span><span>km/h</span><span>km</span><span>{t.sprints}</span>
    </div>
    <ol>{ranked.slice(0, 5).map(row)}</ol>
    {ranked.length > 5 && <details>
      <summary className="cursor-pointer py-3 text-sm font-medium text-sky-200">{t.more} ({ranked.length})</summary>
      <ol start={6}>{ranked.slice(5).map(row)}</ol>
    </details>}
  </section>;
}

export default async function Speed({ searchParams, locale }: SpeedProps & { locale: SiteLanguage }) {
  const report = await readSpeed(searchParams);
  const t = labels[locale];
  return <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-6 tabular-nums text-white sm:px-6 sm:pt-8">
    <h1 className="mb-4 text-2xl font-semibold tracking-tight sm:text-4xl">{t.page}</h1>
    {report ? <>
      <Summary report={report} locale={locale} />
      <Periods report={report} locale={locale} />
      <Ranking report={report} locale={locale} />
      <section className="mt-7 border-t border-white/10 pt-5 text-sm leading-6 text-slate-300">
        <h2 className="text-base font-semibold text-white">{t.about}</h2>
        <p className="mb-3">{t.note}</p>
        <nav className="flex flex-wrap gap-x-5 gap-y-2">
          {(['champions-league','euros','world-cup'] as const).map((slug,i) => {
            const path = localizedPath('/' + slug, locale);
            return path && <Link key={path} href={path} className={link}>
              {competitionName(['Champions Lg','UEFA Euro','FIFA World Cup'][i], locale)} →
            </Link>;
          })}
          <Link href={localizedPath('/coverage', locale) ?? '/coverage'} className={link}>{t.source} →</Link>
        </nav>
      </section>
    </> : <p>{t.noData}</p>}
  </main>;
}
