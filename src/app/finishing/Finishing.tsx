import { versionedChart } from '../lib/chartCache';
import Link from 'next/link';
import { analysis } from '../lib/reportLinks';
import TeamCrest from '../components/TeamCrest';
import { shareUrl } from '../lib/engagement';
import { finishHref, finishImage, finishQuery, teams, windows, type FinishReport } from '../lib/finishing';
import { teamName } from '../lib/footballNames';
import { languageTag, localizedPath, type SiteLanguage } from '../lib/siteLanguages';
import { gameDate, gameHref } from '../localizedGames/matchText';
import PlayActions from '../playmaking/PlayActions';
import Filter from '../shooting/Filter';
import { labels, decimal } from '../shooting/labels';
import { readReport, type Props } from './data';
import { copy, rolling } from './labels';
import { colors } from './plot';
import Rolling from './Trend';

const link = 'text-sky-200 hover:underline focus-visible:outline-2 focus-visible:outline-sky-200';
type Panel = { report: FinishReport; locale: SiteLanguage };

function History({ report, locale }: Panel) {
  const t = copy[locale];
  const { filters, history, games } = report;
  return <div className="mt-7 grid gap-8 lg:grid-cols-2">
    <section>
      <h2 className="mb-3 font-semibold">{filters.team === 'international' ? t.allYears : t.all}</h2>
      <table className="w-full table-fixed text-right text-xs sm:text-sm">
        <thead className="text-slate-300">
          <tr>
            <th scope="col" className="w-[27%] pb-2 text-left font-normal">{labels[locale].games}</th>
            <th scope="col" className="font-normal">{labels[locale].goals}</th>
            <th scope="col" className="font-normal">xG</th>
            <th scope="col" className="font-normal">xGOT</th>
            <th scope="col" className="font-normal" aria-label="xGOT − xG">Δ</th>
          </tr>
        </thead>
        <tbody>
          {history.map(({ season, covered, count, summary }) =>
            <tr key={season} className="border-t border-white/10 data-[selected=true]:bg-white/5" data-selected={filters.season === season}>
              <th scope="row" className="text-left font-normal">
                <Link href={finishHref(locale, { ...filters, season })} prefetch={false} scroll={false} className={link + ' block py-2'}
                  aria-current={season === filters.season}>
                  {season.replace('-', '/')}
                  <span className="block text-xs text-slate-300">{covered}/{count}</span>
                </Link>
              </th>
              <td>{summary?.goals ?? '–'}</td>
              <td>{summary ? decimal(summary.xg,locale) : '–'}</td>
              <td>{summary ? decimal(summary.xgot,locale) : '–'}</td>
              <td className="font-semibold">{summary ? decimal(summary.delta,locale,true) : '–'}</td>
            </tr>)}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-slate-300">Δ = xGOT − xG</p>
    </section>
    {games.length > 0 && <section>
      <h2 className="mb-3 font-semibold">{t.recent}</h2>
      {games.slice(-5).reverse().map(game =>
        <div key={game.id} className="flex items-center gap-2 border-t border-white/10 py-3 text-sm">
          <TeamCrest team={game.opponent} size={22} />
          <Link href={gameHref(game.id, locale)} prefetch={false} className={'grow ' + link}>
            {teamName(game.opponent,locale)} →
            <span className="block text-xs text-slate-300">{gameDate(game.date, locale, true)}</span>
          </Link>
          <div className="shrink-0 text-right text-xs">
            <span className="font-semibold">{labels[locale].goals} {game.goals}</span>
            <a href={game.url} className="block py-1 hover:underline" title="FotMob">
              <span style={{color:colors.xg}}>xG {decimal(game.xg,locale)}</span>
              <span style={{color:colors.xgot}}> · xGOT {decimal(game.xgot,locale)} ↗</span>
            </a>
          </div>
        </div>)}
    </section>}
  </div>;
}

function Report({ report, locale }: Panel) {
  const { filters, history, count, games, summary, trend, span } = report;
  const t = copy[locale];
  const names = labels[locale];
  const year = filters.team === 'international';
  const url = shareUrl(localizedPath('/finishing', locale) ?? '/finishing', finishQuery(filters));
  const href = (update: Partial<typeof filters>) => finishHref(locale, { ...filters, ...update });
  return <>
    <div className="my-4 flex flex-wrap items-center justify-between gap-3">
      <nav aria-label={names.all} className="flex flex-wrap gap-4 sm:gap-6">
        {teams.map(team => <Link key={team} scroll={false} prefetch={false}
          href={href({ team, season: (team === 'international') === year ? filters.season : 'all' })}
          aria-current={filters.team === team}
          className="border-b-2 border-transparent px-1 py-3 text-sm font-medium text-slate-300 transition-colors hover:text-white aria-current:border-sky-300 aria-current:text-white motion-reduce:transition-none">
          {team === 'all' ? names.all : team === 'club' ? names.Club : names.International}
        </Link>)}
      </nav>
      <div className="w-full sm:w-52">
        <Filter label={year ? t.years : t.season} value={href({})} choices={[
          { name: year ? t.allYears : t.all, href: href({ season: 'all' }) },
          ...history.map(({season}) => ({ name: season.replace('-', '/'), href: href({ season }) })),
        ]} />
      </div>
    </div>
    <section className="rounded-2xl border border-white/10 bg-[#0c152d] p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm text-slate-200">{t.sample} <strong className="ml-1 text-white">{games.length}/{count}</strong></h2>
        {summary && <PlayActions key={url} url={url} image={versionedChart(finishImage(locale,filters,true), report)} locale={locale} filename="lamine-yamal-finishing.png" />}
      </div>
      {summary ? <>
        <dl className="mt-4 grid grid-cols-3 gap-3 border-b border-white/10 pb-4">
          {(['goals','xg','xgot'] as const).map(key => <div key={key}>
            <dt className="flex items-center gap-2 text-xs font-medium sm:text-sm">
              {key === 'goals' ? <span className="h-3 w-2 bg-[#a0bce5]/60"/> :
                <span className={'w-5 border-t-2 ' + (key === 'xg' ? 'border-dashed' : '')} style={{borderColor:colors[key]}}/>}
              {key === 'goals' ? names.goals : key === 'xg' ? 'xG' : 'xGOT'}
            </dt>
            <dd className="mt-1 text-2xl font-semibold tracking-tight min-[380px]:text-3xl sm:text-5xl" style={{color:colors[key]}}>
              {key === 'goals' ? summary.goals : decimal(summary[key],locale)}
            </dd>
          </div>)}
        </dl>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-medium">{rolling(span,locale)}</h3>
          <nav className="flex gap-1" aria-label={t.trend}>
            {windows.map(window => window <= games.length ?
              <Link key={window} href={href({ window })} prefetch={false} scroll={false}
                aria-label={rolling(window,locale)} aria-current={span === window}
                className="grid size-10 place-items-center rounded-md text-sm font-medium text-slate-200 transition-colors hover:bg-white/10 aria-current:bg-sky-200 aria-current:text-slate-950 motion-reduce:transition-none">
                {window}
              </Link> : null)}
          </nav>
        </div>
        <Rolling key={url} locale={locale} points={trend} />
      </> : <p className="mt-3">{t.absent}</p>}
      <p className="mt-3 text-sm leading-relaxed text-slate-300">{t.coverage}</p>
    </section>
    <History report={report} locale={locale} />
  </>;
}

export default async function Finishing({searchParams, locale}: Props & {locale: SiteLanguage}) {
  const report = await readReport(searchParams);
  const t = copy[locale];
  return <main lang={languageTag[locale]} className="mx-auto w-full max-w-5xl px-4 pt-6 pb-16 text-white tabular-nums sm:px-6 sm:pt-8">
    <h1 className="text-2xl font-semibold tracking-tight sm:text-4xl">
      <span className="mb-1 block text-sm font-medium tracking-normal text-sky-200">Lamine Yamal · FotMob</span>
      {t.title}
    </h1>
    {report ? <Report report={report} locale={locale} /> : <p role="alert" className="mt-5">{t.absent}</p>}
    <p className="mt-6 border-t border-white/10 py-4 text-sm leading-relaxed text-slate-300">{t.note}</p>
    <Link className={link + ' mr-6 text-sm'} href={localizedPath(analysis.map.path, locale) ?? analysis.map.path}>{analysis.map[locale]} →</Link>
    <Link className={link + ' text-sm'} href={localizedPath('/shooting/xg-xa',locale) ?? '/shooting/xg-xa'}>{t.next} →</Link>
  </main>;
}
