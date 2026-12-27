import { versionedChart } from '../lib/chartCache';
import Link from 'next/link';
import { localizedPath, languageTag, type SiteLanguage } from '../lib/siteLanguages';
import { shotHref, shotImage, shotParams, shotPath, type ShotReport } from '../lib/shotMap';
import { teamName } from '../lib/footballNames';
import { gameDate, gameHref, cardText } from '../localizedGames/matchText';
import { shareUrl } from '../lib/engagement';
import { analysis } from '../lib/reportLinks';
import { labels as matchLabels } from '../pitch-maps/labels';
import { labels, percent } from '../shooting/labels';
import ReportSelection from '../components/ReportSelection';
import PlayActions from '../playmaking/PlayActions';
import Filter from '../shooting/Filter';
import Plot from './Plot';
import { readReport, type Props } from './data';
import { names, scope } from './labels';

type Panel = { report: ShotReport; locale: SiteLanguage };
const link = 'text-sm font-medium text-sky-200 hover:underline';
const choice = 'inline-flex min-h-11 items-center justify-center rounded-md px-3 text-sm font-medium text-slate-300 hover:bg-white/5 aria-current:bg-sky-200 aria-current:text-[#0b1330]';
const columns = 'grid grid-cols-[1.5fr_0.85fr_0.95fr_0.8fr_1fr] items-center gap-1 text-right';

function Distribution({ report, locale }: Panel) {
  const { filters, distribution, overall } = report;
  const t = names[locale], l = labels[locale];
  const rows = [...distribution, { part: 'all' as const, ...overall }];
  return <section className="mt-7">
    <h2 className="text-xl font-semibold">{t.body}</h2>
    <div className={columns + ' mt-4 pb-2 text-xs text-slate-300 [overflow-wrap:anywhere] sm:text-sm'}>
      <span /><span>{l.shots}</span><span>{l.target}</span><span>{l.goals}</span><span>{l.conversion}</span>
    </div>
    {rows.map(row => <Link key={row.part} prefetch={false} href={shotHref(locale, { ...filters, part: row.part })}
      aria-current={filters.part === row.part ? 'true' : undefined}
      className={columns + ' min-h-14 border-t border-white/10 text-sm hover:bg-white/5 aria-current:bg-sky-300/10 sm:text-base'}>
      <span className="text-left font-medium text-sky-200">{t[row.part]}</span>
      <span>{row.attempts}</span><span>{row.target}</span><strong className="text-[#ffce7a]">{row.goals}</strong>
      <span>{percent(row.conversion === null ? null : row.conversion * 100, locale)}</span>
    </Link>)}
    <p className="mt-3 text-sm leading-relaxed text-slate-300">{t.note}</p>
  </section>;
}

function Report({ report, locale }: Panel) {
  const { filters, games, fixture, visible, covered, count } = report;
  const t = names[locale], c = matchLabels[locale];
  const href = (changes: Partial<typeof filters>) => shotHref(locale, { ...filters, ...changes });
  const url = shareUrl(localizedPath(shotPath, locale) ?? shotPath, shotParams(filters));
  const value = href({});
  return <>
    <ReportSelection report={report} locale={locale} href={options => href({ ...options, fixture: null })} />
    <div className="mt-2 grid gap-2 grid-cols-2 sm:grid-cols-[1.5fr_1fr_1fr]">
      <div className="col-span-2 sm:col-span-1"><Filter label={c.match} value={value} choices={[
        { name: c.allGames + ' (' + games.length + ')', href: href({ fixture: null }) },
        ...games.toReversed().map(g => ({ name: gameDate(g.date, locale, true) + ' · ' +
          teamName(g.opponent ?? '', locale), href: href({ fixture: g.id }) })),
      ]} /></div>
      <Filter label={t.source} value={value} choices={[
        { name: t.combined, href: href({ provider: 'all' }) },
        { name: 'FotMob', href: href({ provider: 'fotmob' }) },
        { name: '365Scores', href: href({ provider: '365scores' }) },
      ]} />
      <Filter label={t.body} value={value} choices={(['all', 'left', 'right', 'head'] as const)
        .map(part => ({ name: t[part], href: href({ part }) }))} />
    </div>
    <section className="mt-4 rounded-2xl border border-white/10 bg-[#0b1330]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 p-3 sm:px-5">
        <nav className="flex flex-wrap items-center gap-1" aria-label={t.pitch}>
          {(['pitch','goal'] as const).map(view => <Link key={view} href={href({ view })} scroll={false}
            prefetch={false} className={choice} aria-current={filters.view === view ? 'true' : undefined}>{t[view]}</Link>)}
          <Link href={href({ goalsOnly: !filters.goalsOnly })} scroll={false} prefetch={false}
            aria-current={filters.goalsOnly ? 'true' : undefined}
            className="inline-flex min-h-11 items-center gap-2 px-2 text-sm text-slate-300 hover:text-white aria-current:text-[#ffce7a]">
            <span aria-hidden className={'grid size-4 place-items-center rounded border text-xs ' +
              (filters.goalsOnly ? 'border-[#ffce7a] bg-[#ffce7a] text-[#0b1330]' : 'border-white/40')}>
              {filters.goalsOnly ? '✓' : ''}
            </span>{t.goalsOnly}
          </Link>
        </nav>
        {covered > 0 && <PlayActions key={url} locale={locale} url={url} image={versionedChart(shotImage(locale, filters, true), report)}
          filename={'lamine-yamal-' + filters.provider + '-' + filters.view + '-' + filters.part + (filters.fixture ? '-' + filters.fixture : '') + '.png'} />}
      </div>
      <div className="p-3 sm:p-5">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-1">
          <h2 className="text-sm font-medium sm:text-base">{scope(report, locale)}</h2>
          <span className="text-xs text-slate-300">{t.coverage}: {covered}/{count}</span>
        </div>
        {!covered || (filters.goalsOnly && !visible.length)
          ? <p role="status" className="py-12 text-center text-slate-300">{!covered ? t.missing : t.noGoals}</p>
          : <Plot shots={visible} locale={locale} view={filters.view} />}
        <div className="mt-4 flex flex-wrap justify-between gap-2 border-t border-white/10 pt-3 text-xs text-slate-300">
          <span>{visible.length > 0 && t.inspect}</span>
          {fixture && <Link className={link} prefetch={false} href={gameHref(fixture.id, locale)}>{cardText[locale].details} →</Link>}
          {report.source ? <a href={report.source} className={link}>{report.sources} ↗</a> : <span>{report.sources}</span>}
        </div>
        {visible.some(s => s.provider === '365Scores') && <p className="mt-2 flex items-center gap-2 text-xs text-slate-300">
          <span aria-hidden className="size-2.5 shrink-0 rounded-full border border-white bg-slate-400" />{t.supplement}
        </p>}
      </div>
    </section>
    {covered > 0 && <Distribution report={report} locale={locale} />}
  </>;
}

export default async function Explorer({ locale, searchParams }: Props & { locale: SiteLanguage }) {
  const report = await readReport(searchParams);
  return <main lang={languageTag[locale]} className="mx-auto w-full max-w-5xl px-4 pt-6 pb-16 text-white tabular-nums sm:px-6 sm:pt-8">
    <h1 className="text-2xl font-semibold tracking-tight sm:text-4xl">Lamine Yamal · {names[locale].pitch}</h1>
    {report ? <Report report={report} locale={locale} /> : <p role="alert">{names[locale].missing}</p>}
    <nav className="mt-7 flex flex-wrap gap-5">
      <Link className={link} href={localizedPath(analysis.keepers.path, locale) ?? analysis.keepers.path}>{analysis.keepers[locale]} →</Link>
      <Link className={link} href={localizedPath(analysis.evolution.path, locale) ?? analysis.evolution.path}>{analysis.evolution[locale]} →</Link>
      <Link className={link} href={localizedPath('/finishing', locale) ?? '/finishing'}>{analysis.finishing[locale]} →</Link>
      <Link className={link} href={localizedPath('/attacking-threat', locale) ?? '/attacking-threat'}>{analysis.threat[locale]} →</Link>
      <Link className={link} href={(localizedPath('/pitch-maps', locale) ?? '/pitch-maps') + '?metric=attempts'}>{names[locale].zones} →</Link>
    </nav>
  </main>;
}
