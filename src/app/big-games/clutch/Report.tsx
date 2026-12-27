import { versionedChart } from '../../lib/chartCache';
import Link from 'next/link';
import { impactHref, impactImage, impactParams, kinds, type ClutchReport, type ImpactFilters } from '../../lib/clutch';
import { localizedPath, languageTag, type SiteLanguage } from '../../lib/siteLanguages';
import { analysis } from '../../lib/reportLinks';
import { teamName } from '../../lib/footballNames';
import { shareUrl } from '../../lib/engagement';
import { gameDate, gameHref } from '../../localizedGames/matchText';
import TeamCrest from '../../components/TeamCrest';
import ReportSelection from '../../components/ReportSelection';
import PlayActions from '../../playmaking/PlayActions';
import { labels, context } from '../../shooting/labels';
import { names, selection } from './labels';
import { readReport, type Props } from './data';

const choice = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium text-slate-200 hover:bg-white/10 aria-current:bg-sky-200 aria-current:text-[#0b1330]';
const link = 'text-sm font-medium text-sky-200 hover:underline';
type PropsWithData = { locale: SiteLanguage; report: ClutchReport };

function Plot({ locale, report }: PropsWithData) {
  const { intervals, summary, filters } = report;
  const t = names[locale];
  const peak = Math.max(...intervals.map(i => i.total), 1);
  if (!summary.total) return <p role="status" className="py-12 text-center text-slate-300">{t.empty}</p>;
  return <>
    <div className="my-4 flex flex-wrap items-baseline justify-between gap-3" role="status">
      <h3 className="flex items-baseline gap-3 font-semibold">
        <span className="text-4xl tracking-tight sm:text-5xl">{summary.total}</span>
        <span className="text-lg sm:text-2xl">{filters.type === 'all' ? t.both : t[filters.type]}
          {(filters.late || filters.state !== 'all') && <span className="block text-sm font-medium text-slate-300">{selection(report, locale)}</span>}
        </span>
      </h3>
      <div className="flex flex-wrap gap-4 text-sm">
        {filters.type !== 'assist' && <span className="text-[#ffce7a]">● {t.goal} · {summary.goals}</span>}
        {filters.type !== 'goal' && <span className="text-sky-300">● {t.assist} · {summary.assists}</span>}
      </div>
    </div>
    <ol className="grid grid-cols-7">
      {intervals.map(i => <li key={i.label} className="relative min-w-0">
        <div className="relative mt-7 flex h-36 flex-col items-center justify-end bg-[linear-gradient(to_bottom,#ffffff12_1px,transparent_1px)] bg-[size:100%_25%] sm:h-48">
          <span className="absolute pb-1 text-sm font-semibold sm:text-lg" style={{ bottom: i.total * 100 / peak + '%' }}>{i.total}</span>
          <span className="sr-only">{t.goal}: {i.goals}, {t.assist}: {i.assists}</span>
          <span className="w-3/5 max-w-16 rounded-t-sm bg-sky-300" style={{ height: i.assists * 100 / peak + '%' }} />
          <span className="w-3/5 max-w-16 bg-[#ffce7a]" style={{ height: i.goals * 100 / peak + '%' }} />
        </div>
        <span className="block border-t border-slate-500 pt-2 text-center text-[10px] tracking-tight text-slate-300 max-[365px]:text-[9px] sm:text-sm">
          {i.label}
        </span>
      </li>)}
    </ol>
  </>;
}

function FixtureLog({ locale, report }: PropsWithData) {
  const [goal, assist] = { en: ['Goal', 'Assist'], es: ['Gol', 'Asistencia'], fr: ['But', 'Passe décisive'],
    pt: ['Gol', 'Assistência'], ca: ['Gol', 'Assistència'] }[locale];
  const t = names[locale];
  if (!report.visible.length) return null;
  function item(e: ClutchReport['visible'][number]) {
    return <li key={e.id} className="flex items-center gap-2 border-t border-white/10 py-3 sm:gap-6">
      <Link prefetch={false} href={gameHref(e.match, locale)}
        className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-1 text-sm hover:text-sky-200 sm:grid-cols-[1.25fr_1fr_1fr_auto] sm:gap-3">
        <div className="flex items-center gap-2">
          <TeamCrest team={e.opponent} size={22} />
          <div><span className="font-semibold">{teamName(e.opponent, locale)}</span>
            <time className="block text-xs text-slate-300" dateTime={e.date}>{gameDate(e.date, locale, true)}</time>
          </div>
        </div>
        <span className={'text-right sm:text-left ' + (e.kind === 'goal' ? 'text-[#ffce7a]' : 'text-sky-300')}>
          {e.clock} · {e.kind === 'goal' ? goal : assist}
        </span>
        <span className="text-xs text-slate-300 sm:text-sm">{t[e.impact]}</span>
        <span className="text-right font-semibold">{e.before} → {e.after}</span>
      </Link>
      <a href={e.url} className="py-3 text-xs text-sky-200 hover:underline">ESPN ↗</a>
    </li>;
  }
  return <section className="mt-7">
    <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
      <h2 className="text-xl font-semibold">{t.log} · {report.visible.length}</h2>
      <span className="text-xs text-slate-300">{t.score}</span>
    </div>
    <ol>{report.visible.slice(0, 10).map(item)}</ol>
    {report.visible.length > 10 && <details>
      <summary className="cursor-pointer py-3 text-sm font-medium text-sky-200">{t.log} (+{report.visible.length - 10})</summary>
      <ol>{report.visible.slice(10).map(item)}</ol>
    </details>}
  </section>;
}

function Results({ locale, report }: PropsWithData) {
  const { filters, covered } = report;
  const t = names[locale];
  const href = (patch: Partial<ImpactFilters>) => impactHref(locale, { ...filters, ...patch });
  const url = shareUrl(localizedPath(analysis.clutch.path, locale) ?? analysis.clutch.path, impactParams(filters));
  return <>
    <ReportSelection report={report} locale={locale} href={f => href(f)} />
    <section className="mt-4 rounded-2xl border border-white/10 bg-[#0b1330] p-3 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
        <div className="flex flex-wrap gap-1">
          {kinds.map(type => <Link key={type} aria-current={filters.type === type ? 'true' : undefined}
            className={choice} href={href({ type })} prefetch={false} scroll={false}>
            {type === 'all' ? 'G+A' : t[type]}
          </Link>)}
          <Link aria-current={filters.late ? 'true' : undefined} href={href({ late: !filters.late })}
            prefetch={false} scroll={false} className={choice}>
            <span aria-hidden className="grid size-4 place-items-center rounded border border-current text-xs">{filters.late && '✓'}</span>
            {t.late} · {report.lateCount}
          </Link>
        </div>
        {covered > 0 && <PlayActions key={url} locale={locale} url={url} image={versionedChart(impactImage(locale, filters, true), report)}
          filename={'lamine-yamal-' + filters.state + '-' + filters.type + (filters.late ? '-75' : '') + '.png'} />}
      </div>
      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-1">
        <h2 className="text-sm font-medium text-slate-200 sm:text-base">{context(report, locale)}</h2>
        <span className="text-xs text-slate-300">ESPN · {covered}/{report.games.length} {labels[locale].games}</span>
      </div>
      {covered ? <>
        <Plot report={report} locale={locale} />
        <nav className="mt-5 flex flex-wrap gap-1 border-t border-white/10 pt-3" aria-label={t.all}>
          {report.breakdown.map(b => <Link key={b.state} href={href({ state: filters.state === b.state ? 'all' : b.state })}
            aria-current={filters.state === b.state ? 'true' : undefined} prefetch={false} scroll={false}
            className={choice + ' border border-white/15'}>{t[b.state]} <strong>{b.total}</strong></Link>)}
        </nav>
      </> : <p role="alert" className="py-8">{t.missing}</p>}
    </section>
    <p className="mt-3 text-sm leading-relaxed text-slate-300">{t.note}</p>
    <FixtureLog locale={locale} report={report} />
  </>;
}

export default async function Report({ searchParams, locale }: Props & { locale: SiteLanguage }) {
  const report = await readReport(searchParams);
  const big = { en: 'Big Games', es: 'Grandes partidos', fr: 'Grands matchs', pt: 'Grandes jogos', ca: 'Grans partits' };
  return <main lang={languageTag[locale]} className="mx-auto w-full max-w-5xl px-4 pt-6 pb-16 text-white tabular-nums sm:px-6 sm:pt-8">
    <h1 className="text-2xl font-semibold tracking-tight sm:text-4xl">Lamine Yamal · {analysis.clutch[locale]}</h1>
    {report ? <Results locale={locale} report={report} /> : <p role="alert">{names[locale].missing}</p>}
    <nav className="mt-7 flex flex-wrap gap-5">
      <Link className={link} href={localizedPath('/big-games', locale) ?? '/big-games'}>{big[locale]} →</Link>
      {[analysis.onOff, analysis.pairs, analysis.map].map(a => <Link key={a.path} className={link} href={localizedPath(a.path, locale) ?? a.path}>
        {a[locale]} →
      </Link>)}
    </nav>
  </main>;
}
