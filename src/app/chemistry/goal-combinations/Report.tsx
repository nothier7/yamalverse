import Link from 'next/link';
import TeamCrest from '../../components/TeamCrest';
import ReportSelection from '../../components/ReportSelection';
import PlayActions from '../../playmaking/PlayActions';
import { localizedPath, languageTag, type SiteLanguage } from '../../lib/siteLanguages';
import { comboHref, comboImage, comboParams, type ComboReport } from '../../lib/goalCombinations';
import { teamName } from '../../lib/footballNames';
import { gameDate, gameHref } from '../../localizedGames/matchText';
import { shareUrl } from '../../lib/engagement';
import { analysis } from '../../lib/reportLinks';
import { context, labels } from '../../shooting/labels';
import { names } from './labels';
import { readReport, type Props } from './data';

const link = 'text-sm font-medium text-sky-200 hover:underline';
type Panel = { report: ComboReport; locale: SiteLanguage };

function Leaders({ report, locale }: Panel) {
  const { ranked, goals, total, credited, unknown, selected, filters, covered } = report;
  const t = names[locale];
  const href = (partner: string) => comboHref(locale, { ...filters, partner });
  const url = shareUrl(localizedPath(analysis.pairs.path, locale) ?? analysis.pairs.path, comboParams(filters));
  const leader = ranked[0]?.count ?? 0;
  function row(player: typeof ranked[number]) {
    const active = player.id === selected?.id;
    return <Link key={player.id} scroll={false} href={href(active ? '' : player.id)} prefetch={false}
      aria-current={active ? 'true' : undefined}
      className="group grid min-h-12 grid-cols-[minmax(0,1fr)_1fr_1.5rem] items-center gap-2 rounded-md px-2 py-1 text-sm hover:bg-white/5 aria-current:bg-sky-300/10 sm:grid-cols-[14rem_1fr_3rem] sm:gap-4 sm:text-base">
      <span className="font-medium group-hover:underline">{player.name}</span>
      <span aria-hidden style={{ gridTemplateColumns: `repeat(${leader}, minmax(0, 1fr))` }}
        className="relative grid h-4 place-items-center before:absolute before:inset-x-0 before:h-px before:bg-slate-700">
        {Array.from({ length: leader }, (_, i) =>
          <span key={i} className={'relative rounded-full ' + (i >= player.count ? 'size-1.5 bg-slate-600' :
            'size-2.5 sm:size-3.5 ' + (active || !filters.partner && player.count === leader ? 'bg-[#ffce7a]' : 'bg-sky-300'))} />)}
      </span>
      <strong className="text-right text-lg">{player.count}</strong>
    </Link>;
  }
  return <section className="mt-4 rounded-2xl border border-white/10 bg-[#0b1330] p-3 sm:p-5">
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
      <div><h2 className="font-semibold">{context(report, locale)}</h2>
        <p className="text-xs text-slate-300">{t.covered}: {covered}/{report.games.length}</p></div>
      {!!covered && <PlayActions key={url} locale={locale} url={url} image={comboImage(locale, filters, true)}
        filename={'lamine-yamal-goals-' + (filters.partner || 'all') + '.png'} />}
    </div>
    {!covered || !total ? <p role="status" className="py-10 text-center text-slate-300">
      {covered ? labels[locale].goals + ': 0' : t.missing}</p> : <>
      <div className="my-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-2">
        <span className="flex items-baseline gap-2 text-sm text-slate-300">
          <strong className="text-2xl text-white">{credited}/{total}</strong>{t.provided}
        </span>
        {!!unknown && <Link scroll={false} prefetch={false} className={link + ' aria-current:text-[#ffce7a]'}
          aria-current={filters.partner === 'none' ? 'true' : undefined}
          href={href(filters.partner === 'none' ? '' : 'none')}>{t.unknown}: {unknown}</Link>}
      </div>
      {ranked.slice(0, 6).map(row)}
      {ranked.length > 6 && <details open={selected && ranked.indexOf(selected) >= 6}>
        <summary className="cursor-pointer p-2 py-3 text-sm font-medium text-sky-200">{t.more} ({ranked.length - 6})</summary>
        {ranked.slice(6).map(row)}
      </details>}
      <div className="mt-2 flex items-center justify-between gap-2 border-t border-white/10 px-2 pt-3">
        <span role="status" className="font-semibold text-[#ffce7a]">
          {selected ? selected.name + ' → Yamal' : filters.partner ? t.unknown : t.all} · {goals.length}
        </span>
        {filters.partner && <Link className={link} scroll={false} href={href('')}>{t.all}</Link>}
      </div>
    </>}
  </section>;
}

function GoalList({ report, locale }: Panel) {
  const t = names[locale];
  return <section className="mt-7">
    <h2 className="text-xl font-semibold">{labels[locale].goals} · {report.goals.length}</h2>
    <p className="mb-3 text-sm text-slate-300">{t.score}</p>
    <ol>{report.goals.map(g => <li key={g.event}
      className="flex items-center gap-2 border-t border-white/10 py-3 text-sm sm:gap-6 sm:text-base">
      <Link href={gameHref(g.match, locale)} prefetch={false}
        className="grid min-w-0 flex-1 grid-cols-[1fr_auto_auto] items-center gap-x-2 gap-y-1 hover:text-sky-200 sm:grid-cols-[8rem_1fr_1fr_4rem_3rem] sm:gap-4">
        <time className="col-span-3 text-xs text-slate-300 sm:col-span-1 sm:text-sm" dateTime={g.date}>{gameDate(g.date, locale, true)}</time>
        <span className="flex items-center gap-2 font-medium"><TeamCrest team={g.opponent} size={20} />{teamName(g.opponent, locale)}</span>
        <span className="col-span-3 row-start-3 text-xs text-slate-300 sm:col-span-1 sm:row-auto sm:text-sm">
          {g.name ? t.partner + ': ' + g.name : t.unknown}
        </span>
        <span className="text-right text-[#ffce7a]">{g.minute}</span>
        <strong className="text-right">{g.score}</strong>
      </Link>
      <a className="py-3 text-xs text-sky-200 hover:underline" href={g.url}>FotMob ↗</a>
    </li>)}</ol>
  </section>;
}

export default async function Report({ locale, searchParams }: Props & { locale: SiteLanguage }) {
  const report = await readReport(searchParams);
  const t = names[locale];
  return <main lang={languageTag[locale]} className="mx-auto w-full max-w-5xl px-4 pt-6 pb-16 text-white tabular-nums sm:px-6 sm:pt-8">
    <h1 className="text-2xl font-semibold tracking-tight sm:text-4xl">{t.title}</h1>
    {report ? <>
      <ReportSelection report={report} locale={locale} href={filters => comboHref(locale, { ...filters, partner: '' })} />
      <Leaders report={report} locale={locale} />
      <p className="mt-3 text-sm leading-relaxed text-slate-300">{t.note}</p>
      <nav className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
        {[analysis.chemistry, analysis.map, analysis.keepers].map(a =>
          <Link key={a.path} className={link} href={localizedPath(a.path, locale) ?? a.path}>{a[locale]} →</Link>)}
      </nav>
      {!!report.goals.length && <GoalList report={report} locale={locale} />}
    </> : <p role="alert">{t.missing}</p>}
  </main>;
}
