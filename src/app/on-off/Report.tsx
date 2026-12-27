import { versionedChart } from '../lib/chartCache';
import Link from 'next/link';
import ReportSelection from '../components/ReportSelection';
import TeamCrest from '../components/TeamCrest';
import { shareUrl } from '../lib/engagement';
import { teamName } from '../lib/footballNames';
import { onOffHref, onOffImage, onOffParams, type OnOff } from '../lib/onOff';
import { analysis } from '../lib/reportLinks';
import { languageTag, localizedPath, type SiteLanguage } from '../lib/siteLanguages';
import { gameDate, gameHref } from '../localizedGames/matchText';
import PlayActions from '../playmaking/PlayActions';
import { context } from '../shooting/labels';
import { readReport, type Props } from './data';
import { rate, selection, text } from './labels';

type Panel = { report: OnOff; locale: SiteLanguage };
const choice = 'inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-sm font-medium text-slate-200 hover:bg-white/10 aria-current:bg-sky-200 aria-current:text-[#0b1330] sm:px-3';
const link = 'text-sm font-medium text-sky-200 hover:underline';
const signed = (n: number) => (n > 0 ? '+' : '') + n;

function Filters({ report, locale }: Panel) {
  const { filters } = report, t = text[locale];
  const url = shareUrl(localizedPath(analysis.onOff.path, locale) ?? analysis.onOff.path, onOffParams(filters));
  return <div className="border-b border-white/10 pb-3">
    <div className="flex flex-wrap justify-between gap-3">
      <nav aria-label={t.role} className="flex flex-wrap gap-1">
        {report.roles.map(({ role, n }) => (
          <Link key={role} className={choice} prefetch={false} scroll={false}
            href={onOffHref(locale, { ...filters, role, entry: 'all' })}
            aria-current={filters.role === role ? 'true' : undefined}>
            {t[role]} <strong>{n}</strong>
          </Link>
        ))}
      </nav>
      {report.visible.length > 0 && <PlayActions key={url} locale={locale} url={url}
        image={versionedChart(onOffImage(locale, filters, true), report)} filename={'lamine-yamal-on-off-' + filters.role + '-' + filters.entry + '.png'} />}
    </div>
    {filters.role === 'sub' && <nav aria-label={t.atEntry} className="mt-3 flex flex-wrap items-center gap-1">
      <span className="mr-2 text-sm text-slate-300">{t.atEntry}</span>
      {report.entries.map(({ entry, n }) => (
        <Link key={entry} className={choice + ' border border-white/15'} scroll={false} prefetch={false}
          aria-current={filters.entry === entry ? 'true' : undefined}
          href={onOffHref(locale, { ...filters, role: 'sub', entry })}>
          {entry === 'all' ? t.any : t[entry]} <strong>{n}</strong>
        </Link>
      ))}
    </nav>}
  </div>;
}

function Chart({ report, locale }: Panel) {
  const { on, off } = report, t = text[locale];
  const peak = Math.max(1, ...[on, off].flatMap(s => s.rates ? [s.rates.conceded, s.rates.scored] : []));
  const sides = ['on', 'off'] as const;
  const stats = ['scored', 'conceded'] as const;
  return <div role="status">
    <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 py-4">
      <h2 className="text-sm font-medium sm:text-base">{context(report, locale)}</h2>
      <span className="text-xs text-slate-300">{selection(report, locale)}</span>
    </div>
    <div className="grid grid-cols-2 divide-x divide-white/15 py-1 text-center">
      {sides.map(side => <div key={side}>
        <h3 className={'text-sm font-semibold sm:text-lg ' + (side === 'on' ? 'text-[#ffce7a]' : 'text-sky-300')}>{t[side]}</h3>
        <p className="mt-1 text-xs text-slate-300 sm:text-sm">
          {report[side].minutes?.toLocaleString(languageTag[locale]) ?? '—'} min
        </p>
      </div>)}
    </div>
    <div className="mt-1 grid grid-cols-[1fr_36%_1fr] items-center gap-y-2 text-center text-xs text-slate-200 sm:text-base">
      {([...stats, 'difference'] as const).map(key => <div className="contents" key={key}>
        <strong className="col-start-1 text-2xl tracking-tight text-white sm:text-4xl">
          {key === 'difference' ? signed(on[key]) : on[key]}
        </strong>
        <span>{t[key]}</span>
        <strong className="text-2xl tracking-tight text-white sm:text-4xl">
          {key === 'difference' ? signed(off[key]) : off[key]}
        </strong>
      </div>)}
    </div>
    <div className="mt-5 border-t border-white/10 pt-3">
      <h3 className="text-center text-sm font-semibold">{t.per90}</h3>
      {stats.map(stat => <div key={stat} className="mt-3">
        <p className="mb-1 text-center text-xs text-slate-300 sm:text-sm">{t[stat]}</p>
        <div className="grid grid-cols-2 gap-1.5">
          {sides.map(side => {
            const value = report[side].rates?.[stat];
            return <div key={side} className={'flex items-center gap-2 ' + (side === 'off' ? 'flex-row-reverse' : '')}>
              <span className={'w-10 text-base font-semibold sm:w-14 sm:text-xl ' + (side === 'off' ? 'text-right' : '')}>
                <span className="sr-only">{t[side]}: </span>{rate(value, locale)}
              </span>
              <div className={'flex h-3 flex-1 rounded-sm bg-white/5 sm:h-4 ' + (side === 'on' ? 'justify-end' : '')}>
                {value !== undefined && <div className={side === 'on' ? 'rounded-l-sm bg-[#ffce7a]' : 'rounded-r-sm bg-sky-300'}
                  style={{ width: value * 100 / peak + '%' }} />}
              </div>
            </div>;
          })}
        </div>
      </div>)}
    </div>
    {report.filters.role === 'sub' && <p className="mt-5 flex flex-wrap justify-center gap-3 border-t border-white/10 pt-4 text-sm">
      <span className="text-slate-300">{t.results}</span>
      {[report.won, report.drawn, report.lost].map((value, i) => <span key={t.wdl[i]}>{t.wdl[i]} <strong>{value}</strong></span>)}
    </p>}
  </div>;
}

function Log({ report, locale }: Panel) {
  const t = text[locale];
  function fixture(g: OnOff['visible'][number]) {
    const from = g.entry ? g.off : { scored: 0, conceded: 0 };
    const to = g.entry ? g.end : g.on;
    return <li key={g.id} className="flex items-center gap-2 border-t border-white/10 py-3 sm:gap-5">
      <Link prefetch={false} href={gameHref(g.id, locale)}
        className="grid min-w-0 flex-1 grid-cols-[1fr_auto] items-center gap-x-2 gap-y-1 text-sm hover:text-sky-200 sm:grid-cols-[1.25fr_1fr_1fr_auto]">
        <span className="flex items-center gap-2">
          <TeamCrest team={g.opponent} size={22} />
          <span className="font-semibold">{teamName(g.opponent, locale)}
            <time className="block text-xs font-normal text-slate-300" dateTime={g.date}>{gameDate(g.date, locale, true)}</time>
          </span>
        </span>
        <span className="text-right text-xs text-slate-300 sm:text-left sm:text-sm">
          {g.clock ? (g.entry ? t.cameOn : t.wentOff) + ' ' + g.clock : t.full}
        </span>
        <strong className="text-[#ffce7a]"><span className="sr-only">{t.on}: </span>
          {from.scored}–{from.conceded} → {to.scored}–{to.conceded}
        </strong>
        <span className="text-right text-xs text-slate-300 sm:text-sm">{t.final} {g.end.scored}–{g.end.conceded}</span>
      </Link>
      <a className="py-3 text-xs text-sky-200 hover:underline" href={g.url}>ESPN ↗</a>
    </li>;
  }
  return <section className="mt-7">
    <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
      <h2 className="text-xl font-semibold">{t.log} · {report.visible.length}</h2>
      <span className="text-xs font-medium text-[#ffce7a]">{t.on} · {t.cameOn} → {t.wentOff}</span>
    </div>
    <ol>{report.visible.slice(0, 10).map(fixture)}</ol>
    {report.visible.length > 10 && <details>
      <summary className="cursor-pointer py-3 text-sm font-medium text-sky-200">{t.log} (+{report.visible.length - 10})</summary>
      <ol>{report.visible.slice(10).map(fixture)}</ol>
    </details>}
  </section>;
}

function Results({ report, locale }: Panel) {
  const t = text[locale];
  return <>
    <ReportSelection report={report} locale={locale} href={filters => onOffHref(locale, { ...report.filters, ...filters })} />
    <section className="mt-4 rounded-2xl border border-white/10 bg-[#0b1330] p-3 sm:p-5">
      <Filters report={report} locale={locale} />
      {report.visible.length ? <Chart report={report} locale={locale} /> :
        <p role="status" className="py-8 text-center">{report.covered ? t.empty : t.missing}</p>}
    </section>
    <p className="mt-3 text-sm leading-relaxed text-slate-300">{t.note} {t.rate}</p>
    <p className="mt-2 text-xs text-slate-300">ESPN · {t.reviewed} {report.covered}/{report.games.length}</p>
    {report.visible.length > 0 && <Log report={report} locale={locale} />}
  </>;
}

export default async function Report({ searchParams, locale }: Props & { locale: SiteLanguage }) {
  const report = await readReport(searchParams);
  return <main lang={languageTag[locale]} className="mx-auto w-full max-w-5xl px-4 pt-6 pb-16 text-white tabular-nums sm:px-6 sm:pt-8">
    <h1 className="text-2xl font-semibold tracking-tight sm:text-4xl">{text[locale].title}</h1>
    {report ? <Results report={report} locale={locale} /> : <p role="alert">{text[locale].missing}</p>}
    <nav className="mt-7 flex flex-wrap gap-5">
      {[analysis.clutch, analysis.pairs].map(a => <Link key={a.path} className={link}
        href={localizedPath(a.path, locale) ?? a.path}>{a[locale]} →</Link>)}
    </nav>
  </main>;
}
