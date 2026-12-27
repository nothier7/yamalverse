import { versionedChart } from '../../lib/chartCache';
import Link from 'next/link';
import ReportSelection from '../../components/ReportSelection';
import { shareUrl } from '../../lib/engagement';
import { keeperProfiles, keeperProfilePath } from '../../lib/goalkeeperProfiles';
import { teamName } from '../../lib/footballNames';
import { keeperHref, keeperImage, keeperParams, keeperPath, type KeeperReport } from '../../lib/goalkeepers';
import { languageTag, localizedPath, type SiteLanguage } from '../../lib/siteLanguages';
import { gameDate, gameHref } from '../../localizedGames/matchText';
import PlayActions from '../../playmaking/PlayActions';
import { resultText } from '../../shot-map/geometry';
import { names as maps } from '../../shot-map/labels';
import Filter from '../Filter';
import { context, labels } from '../labels';
import { readReport, type Props } from './data';
import { names } from './labels';
import { plot, stats } from './Poster';

const link = 'text-sm font-medium text-sky-200 hover:underline';
const grid = 'grid grid-cols-[minmax(0,1fr)_repeat(2,4rem)] items-center gap-1 text-right sm:grid-cols-[minmax(0,1fr)_repeat(2,5rem)]';

function Battles({ report, locale }: { report: KeeperReport; locale: SiteLanguage }) {
  const { selected, ranking, filters, visible } = report;
  const t = names[locale];
  const href = (keeper: number | null) => keeperHref(locale, { ...filters, keeper });
  const share = shareUrl(localizedPath(keeperPath, locale) ?? keeperPath, keeperParams(filters));
  const recent = visible.toReversed();
  const featured = keeperProfiles.filter(p => ranking.some(k => k.id === p.id));
  return <>
    <ReportSelection report={report} locale={locale} href={f => keeperHref(locale, { ...f, keeper: null })} />
    <section id="duels" className="mt-4 scroll-mt-20 rounded-2xl border border-white/10 bg-[#0b1330]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-3 sm:p-5">
        <div className="w-full sm:w-72">
          <Filter label={t.keeper} value={href(filters.keeper)} choices={[
            { name: t.all + ' (' + ranking.length + ')', href: href(null) },
            ...ranking.toSorted((a,b) => a.name.localeCompare(b.name, locale))
              .map(k => ({ name: k.name, href: href(k.id) })),
          ]} />
        </div>
        {visible.length > 0 && <PlayActions key={share} locale={locale} url={share} image={versionedChart(keeperImage(locale, filters, true), report)}
          filename={'lamine-yamal-vs-' + (filters.keeper ?? 'goalkeepers') + '.png'} />}
      </div>
      <div className="p-3 sm:p-5">
        <h2 className="font-semibold">{selected ? 'Lamine Yamal vs ' + selected.name : context(report, locale)}</h2>
        {selected && <p className="mt-1 text-sm text-slate-300">{context(report, locale)}</p>}
        {!visible.length ? <p role="status" className="py-12 text-center text-slate-300">{t.missing}</p> :
          <div className="grid items-center sm:grid-cols-[2fr_1fr] sm:gap-6">
            {plot(report)}
            <dl className="flex justify-around sm:block">
              {stats(report, locale).map(s => <div key={s.label} style={{ color: s.color }}
                className="flex flex-col-reverse items-center justify-between py-2 sm:flex-row sm:border-t sm:border-white/10">
                <dt className="text-sm font-medium sm:text-base">{s.label}</dt>
                <dd className="text-3xl font-bold tracking-tight sm:text-4xl">{s.value}</dd>
              </div>)}
            </dl>
          </div>}
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 border-t border-white/10 pt-3 text-xs text-slate-300">
          <span>{report.sources} · {maps[locale].coverage}: {report.mapped}/{report.games.length}</span>
          <span>{t.identified}: {report.assigned}/{report.eligible}</span>
          {report.unplaced > 0 && <span>{t.omitted}: {report.unplaced}</span>}
        </div>
      </div>
    </section>
    <p className="mt-3 text-sm leading-relaxed text-slate-300">{t.note}</p>
    {!!featured.length && <nav className="mt-6">
      <h2 className="font-semibold">{t.profiles}</h2>
      <div className="mt-1 flex flex-wrap gap-x-5">
        {featured.map(p => <Link className={link + ' inline-flex min-h-10 items-center'} prefetch={false}
          key={p.id} href={localizedPath(keeperProfilePath(p.slug), locale) ?? keeperProfilePath(p.slug)}>
          {p.name} →
        </Link>)}
      </div>
    </nav>}
    {!!visible.length && <div className="mt-7 grid items-start gap-7 lg:grid-cols-2">
      <section className={selected ? 'lg:order-last' : ''}>
        <h2 className="mb-4 text-xl font-semibold">{t.all}</h2>
        <div className={grid + ' pb-2 text-xs text-slate-300'}>
          <span className="text-left">{t.duels}</span><span>{labels[locale].goals}</span><span>{t.saves}</span>
        </div>
        <div className="max-h-[33rem] overflow-y-auto">
          {ranking.map(k => <Link key={k.id} prefetch={false} href={href(k.id) + '#duels'}
            aria-current={k.id === filters.keeper ? 'true' : undefined}
            className={grid + ' min-h-16 border-t border-white/10 py-2 text-sm hover:bg-white/5 focus-visible:outline-offset-[-2px] aria-current:bg-sky-300/10'}>
            <div className="text-left">
              <span className="font-medium">{k.name} · {k.total}</span>
              <div aria-hidden className="mt-2 flex h-1.5 overflow-hidden rounded-sm" style={{ width: k.total * 100 / ranking[0].total + '%' }}>
                <span className="bg-[#ffce7a]" style={{ flex: k.goals }} /><span className="bg-[#81dafa]" style={{ flex: k.saves }} />
              </div>
            </div>
            <strong className="text-[#ffce7a]">{k.goals}</strong><strong className="text-[#81dafa]">{k.saves}</strong>
          </Link>)}
        </div>
      </section>
      <section>
        <h2 className="mb-4 text-xl font-semibold">{t.log}</h2>
        <ol className="max-h-[35rem] overflow-y-auto">
          {(selected ? recent : recent.slice(0, 8)).map(d =>
            <li key={d.id} className="flex items-center justify-between gap-2 border-t border-white/10 py-3 text-sm">
              <div>
                <Link className={link} href={gameHref(d.match, locale)} prefetch={false}>
                  {teamName(d.opponent, locale)} · {gameDate(d.date, locale, true)}
                </Link>
                <div>{d.minute} · <strong className={d.result === 'goal' ? 'text-[#ffce7a]' : 'text-[#81dafa]'}>
                  {resultText[locale][d.result]}</strong> · {d.name}</div>
              </div>
              <a href={d.url} className="shrink-0 text-right text-xs text-slate-300 hover:underline">{t[d.source]} ↗<br />{d.provider}</a>
            </li>)}
        </ol>
      </section>
    </div>}
  </>;
}

export default async function Report({ locale, searchParams }: Props & { locale: SiteLanguage }) {
  const report = await readReport(searchParams);
  const map = '/shooting/shot-map';
  return <main lang={languageTag[locale]} className="mx-auto w-full max-w-5xl px-4 pt-6 pb-16 text-white tabular-nums sm:px-6 sm:pt-8">
    <h1 className="text-2xl font-semibold tracking-tight sm:text-4xl">Lamine Yamal · {names[locale].title}</h1>
    {report ? <Battles report={report} locale={locale} /> : <p role="alert">{names[locale].missing}</p>}
    <nav className="mt-7">
      <Link className={link} href={localizedPath(map, locale) ?? map}>{maps[locale].pitch} →</Link>
    </nav>
  </main>;
}
