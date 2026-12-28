import { versionedChart } from '../../lib/chartCache';
import Image from 'next/image';
import { copy } from '../labels';
import Link from 'next/link';
import TeamCrest from '../../components/TeamCrest';
import ReportSelection from '../../components/ReportSelection';
import PlayActions from '../../playmaking/PlayActions';
import { localizedPath, languageTag, type SiteLanguage } from '../../lib/siteLanguages';
import { directions, comboHref, comboImage, comboParams, type ComboReport } from '../../lib/goalCombinations';
import { teamName } from '../../lib/footballNames';
import { gameDate, gameHref } from '../../localizedGames/matchText';
import { shareUrl } from '../../lib/engagement';
import { analysis } from '../../lib/reportLinks';
import { context, labels } from '../../shooting/labels';
import { directionLabels, heading, names, situation } from './labels';
import { readReport, type Props } from './data';

const link = 'text-sm font-medium text-sky-200 hover:underline';
type Panel = { report: ComboReport; locale: SiteLanguage };

const portraits = new Map([
  ['yamal','250176450'], ['705450','250096309'], ['1083323','250143693'], ['1404415','250164780'],
  ['espn-168531','250024448'], ['638622','50327423'],
]);
function Player({ id, name }: { id: string; name: string }) {
  const portrait = portraits.get(id);
  const initials = name.split(' ').map(w => w[0]).slice(0, 2).join('');
  const crop = portrait === '50327423' ? 'origin-[60%_0%] scale-200 object-[50%_6%]' :
    portrait === '250143693' ? 'origin-[5%_0%] scale-125 object-top' : 'object-top';
  return <span className="flex min-w-0 flex-col items-center gap-2 text-center text-sm font-semibold sm:text-lg">
    <span aria-hidden className="grid size-14 place-items-center overflow-hidden rounded-full border-2 border-slate-500 bg-[#17284b] text-xl sm:size-20 sm:text-3xl">
      {portrait ? <Image src={'/partners/' + portrait + '.jpg'} alt="" width={112} height={112} unoptimized
        className={'size-full object-cover ' + crop} /> : initials}
    </span>
    <span className="[overflow-wrap:anywhere]">{name}</span>
  </span>;
}

function Leaders({ report, locale }: Panel) {
  const { ranked, credited, sent, unknown, selected, filters, covered } = report;
  const t = names[locale], c = copy[locale], modes = directionLabels(locale);
  const href = (partner: string, direction = filters.direction) => comboHref(locale, { ...filters, partner, direction });
  const url = shareUrl(localizedPath(analysis.pairs.path, locale) ?? analysis.pairs.path, comboParams(filters));
  const pair = selected ?? ranked[0];
  const grid = 'grid grid-cols-[minmax(0,1fr)_3.8rem_3.8rem_2.5rem] items-center gap-1 px-1 sm:grid-cols-[1fr_7rem_7rem_5rem] sm:px-3';
  function row(player: typeof ranked[number]) {
    const active = player.id === selected?.id;
    return <Link key={player.id} scroll={false} href={href(active ? '' : player.id)} prefetch={false}
      aria-current={active ? 'true' : undefined}
      className={grid + ' group min-h-12 rounded-md py-1 text-right text-sm hover:bg-white/5 aria-current:bg-sky-300/10 sm:text-base'}>
      <span className="flex min-w-0 items-center gap-4 text-left font-medium group-hover:underline">
        <span className="w-full [overflow-wrap:anywhere] sm:w-48">{player.name}</span>
        <span className="hidden flex-1 sm:block" aria-hidden>
          <span className="flex h-2 overflow-hidden rounded-sm" style={{ width: 100 * player.count / ranked[0].count + '%' }}>
            {filters.direction !== 'to-yamal' && <span className="bg-sky-300" style={{ flex: player.sent }}/>}
            {filters.direction !== 'from-yamal' && <span className="bg-[#ffce7a]" style={{ flex: player.received }}/>}
          </span>
        </span>
      </span>
      <span className="text-sky-300">{player.sent}</span><span className="text-[#ffce7a]">{player.received}</span>
      <strong>{player.sent + player.received}</strong>
    </Link>;
  }
  return <section className="mt-4 rounded-2xl border border-white/10 bg-[#0b1330] p-3 sm:p-5">
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
      <div><h2 className="font-semibold">{context(report, locale)}</h2>
        <p className="text-xs text-slate-300">{t.covered}: {report.incoming === report.outgoing
          ? covered + '/' + report.games.length
          : c.sent + ' ' + report.outgoing + '/' + report.games.length + ' · ' + c.received + ' ' + report.incoming + '/' + report.games.length}</p></div>
      {!!covered && <PlayActions key={url} locale={locale} url={url} image={versionedChart(comboImage(locale, filters, true), report)}
        filename={'lamine-yamal-' + filters.direction + '-' + (filters.partner || 'all') + '.png'} />}
    </div>
    <nav aria-label={t.title} className="mt-3 flex flex-wrap gap-1">
      {directions.map(d => <Link key={d} prefetch={false} scroll={false}
        href={href(selected && (d === 'both' || (d === 'from-yamal' ? selected.sent : selected.received)) ? selected.id : '', d)}
        className="inline-flex min-h-11 items-center gap-1 rounded-md px-2 text-xs font-medium text-slate-200 hover:bg-white/10 aria-current:bg-sky-200 aria-current:text-[#0b1330] sm:px-4 sm:text-sm"
        aria-current={filters.direction === d ? 'true' : undefined}>
        {modes[d]} <strong>{d === 'both' ? sent + credited : d === 'from-yamal' ? sent : credited}</strong>
      </Link>)}
    </nav>
    {pair && filters.partner !== 'none' && <Link prefetch={false} scroll={false} href={href(selected ? '' : pair.id)}
      className="group mx-auto grid max-w-xl grid-cols-[1fr_1.4fr_1fr] items-start gap-2 py-5 hover:underline sm:py-7">
      <Player id="yamal" name="Lamine Yamal"/>
      <span className="flex flex-col items-center gap-1 text-sm font-bold sm:text-lg">
        {([true, false] as const).map(out => <span key={String(out)}
          className={'flex w-full items-center gap-2 ' + (out ? 'text-sky-300' : 'rotate-180 text-[#ffce7a]')}>
          <span className="sr-only">{out ? c.sent : c.received}</span>
          <span className={'h-0.5 flex-1 bg-current ' + ((out ? pair.sent : pair.received) ? '' : 'opacity-25')}/>
          <strong className={out ? '' : 'rotate-180'}>{out ? pair.sent : pair.received}</strong>
          <span className="relative h-0.5 flex-1 bg-current after:absolute after:-top-1 after:right-0 after:size-2.5 after:rotate-45 after:border-t-2 after:border-r-2"/>
        </span>)}
      </span>
      <Player id={pair.id} name={pair.name}/>
    </Link>}
    {!pair && <p className="py-5">{covered ? modes[filters.direction] + ': 0' : t.missing}</p>}
    {pair && <>
      <div className={grid + ' min-h-11 border-b border-white/10 text-right text-xs text-slate-300 sm:text-sm'}>
        <span className="text-left">{c.partner}</span><span>{c.sent}</span><span>{c.received}</span><span>{t.total}</span>
      </div>
      {ranked.slice(0, 6).map(row)}
      {ranked.length > 6 && <details open={selected && ranked.indexOf(selected) >= 6}>
        <summary className="cursor-pointer p-2 py-3 text-sm font-medium text-sky-200">{t.more} ({ranked.length - 6})</summary>
        {ranked.slice(6).map(row)}
      </details>}
    </>}
    <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-2 pt-3">
      <span role="status" className="font-semibold text-[#ffce7a]">{filters.partner ? heading(report, locale) : labels[locale].goals} · {report.goals.length}</span>
      {filters.partner && <Link className={link} scroll={false} href={href('')}>{t.all}</Link>}
      {!!unknown && filters.direction !== 'from-yamal' && <Link prefetch={false} className={link} href={href('none') + '#goals'}>{t.unknown}: {unknown}</Link>}
    </div>
  </section>;
}

function GoalList({ report, locale }: Panel) {
  const t = names[locale];
  return <section id="goals" className="mt-7 scroll-mt-16">
    <h2 className="text-xl font-semibold">{labels[locale].goals} · {report.goals.length}</h2>
    {report.filters.direction !== 'from-yamal' && <p className="mb-3 text-sm text-slate-300">{t.score}</p>}
    <ol>{report.goals.map(g => <li key={g.event}
      className="flex items-center gap-2 border-t border-white/10 py-3 text-sm sm:gap-6 sm:text-base">
      <Link href={gameHref(g.match, locale)} prefetch={false}
        className="grid min-w-0 flex-1 grid-cols-[1fr_auto_auto] items-center gap-x-2 gap-y-1 hover:text-sky-200 sm:grid-cols-[8rem_1fr_1fr_4rem_3rem] sm:gap-4">
        <time className="col-span-3 text-xs text-slate-300 sm:col-span-1 sm:text-sm" dateTime={g.date}>{gameDate(g.date, locale, true)}</time>
        <span className="flex items-center gap-2 font-medium"><TeamCrest team={g.opponent} size={20} />{teamName(g.opponent, locale)}</span>
        <span className="col-span-3 row-start-3 text-xs text-slate-300 sm:col-span-1 sm:row-auto sm:text-sm">
          {g.direction === 'from-yamal' ? 'Yamal → ' + g.name : g.name ? g.name + ' → Yamal' : t.unknown}
        </span>
        <span className="text-right text-[#ffce7a]">{g.minute}</span>
        <strong className="text-right">{g.direction === 'to-yamal' ? g.score : ''}</strong>
      </Link>
      <div className="max-w-20 text-right text-xs text-sky-200 sm:max-w-40">
        <a className="inline-block py-2 hover:underline" href={g.direction === 'to-yamal' ? g.url :
          'https://www.espn.com/soccer/commentary/_/gameId/' + g.url.split('event=')[1]}>{g.direction === 'to-yamal' ? 'FotMob' : 'ESPN'} ↗</a>
        {g.direction === 'to-yamal' && g.contextUrl && <a className="block py-1 hover:underline" href={g.contextUrl}>{situation(g.context, locale)} ↗</a>}
        {g.direction === 'to-yamal' && g.disputed && <a className="block text-amber-200 hover:underline" href={g.disputed}>{t.disputed} ↗</a>}
        {g.direction === 'to-yamal' && g.alternative && <a className="block py-1 hover:underline" href={g.alternative.uefa}>
          UEFA: {g.alternative.provider} ↗
        </a>}
      </div>
    </li>)}</ol>
  </section>;
}

export default async function Report({ locale, searchParams }: Props & { locale: SiteLanguage }) {
  const report = await readReport(searchParams);
  const t = names[locale];
  return <main lang={languageTag[locale]} className="mx-auto w-full max-w-5xl px-4 pt-6 pb-16 text-white tabular-nums sm:px-6 sm:pt-8">
    <h1 className="text-2xl font-semibold tracking-tight sm:text-4xl">{t.title}</h1>
    {report ? <>
      <ReportSelection report={report} locale={locale} href={filters => comboHref(locale, { ...filters, partner: '', direction: report.filters.direction })} />
      <Leaders report={report} locale={locale} />
      <p className="mt-3 text-sm leading-relaxed text-slate-300">{t.note} <a className={link} href="/partners/credits.txt">{t.photos} ↗</a></p>
      <nav className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
        {[analysis.chances, analysis.teammates, analysis.chemistry, analysis.map, analysis.keepers].map(a =>
          <Link key={a.path} className={link} href={localizedPath(a.path, locale) ?? a.path}>{a[locale]} →</Link>)}
      </nav>
      {!!report.goals.length && <GoalList report={report} locale={locale} />}
    </> : <p role="alert">{t.missing}</p>}
  </main>;
}
