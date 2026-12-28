import { versionedChart } from '../lib/chartCache';
import Link from 'next/link';
import { metrics, teams, windows, threatHref, threatImage, threatParams, threatPath, type ThreatReport } from '../lib/attackingThreat';
import { languageTag, localizedPath, type SiteLanguage } from '../lib/siteLanguages';
import { shareUrl } from '../lib/engagement';
import { teamName } from '../lib/footballNames';
import { gameDate, gameHref } from '../localizedGames/matchText';
import TeamCrest from '../components/TeamCrest';
import Filter from '../shooting/Filter';
import PlayActions from '../playmaking/PlayActions';
import { readReport, type Props } from './data';
import { labels, signed, sourceLabel, matchSource, display } from './labels';
import Timeline from './Timeline';

type Panel = { report: ThreatReport; lang: SiteLanguage };

function Controls({ report: { filters, seasons }, lang }: Panel) {
  const t = labels[lang];
  const href = (change: Partial<typeof filters>) => threatHref(lang, { ...filters, ...change });
  const value = href({});
  const all = filters.team === 'international' ? t.years : t.period;
  return <div className="mb-4 grid grid-cols-2 gap-2 md:grid-cols-[1fr_1fr_1.6fr_0.8fr]">
    <Filter label={t.all} value={value} choices={teams.map(team => ({
      name: team === 'all' ? t.all : teamName(team === 'club' ? 'Barcelona' : 'Spain', lang),
      href: href({ team, season: team === filters.team ? filters.season : 'all' }),
    }))} />
    <Filter label={all} value={value} choices={['all', ...seasons].map(season => ({
      name: season === 'all' ? all : season.replace('-', '/'), href: href({ season }),
    }))} />
    <Filter label={t.metric} value={value} choices={metrics.map(metric => ({ name: t[metric], href: href({ metric }) }))} />
    <Filter label={t.window} value={value} choices={windows.map(window => ({ name: window + ' ' + t.games, href: href({ window }) }))} />
  </div>;
}

function Diagram({ report, lang }: Panel) {
  const { active, ceiling, sample, filters } = report;
  const { now, before, change, key } = active;
  const t = labels[lang];
  return <section className="rounded-2xl border border-white/10 bg-[#0d1533] px-3 py-4 sm:p-6">
    <h2 className="font-semibold text-sky-100 sm:text-lg">{t[key]} <span className="text-sm font-normal text-slate-300">· {sourceLabel(key, report.thirdSources.sample)}</span></h2>
    <div className="mb-4 mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 sm:gap-10">
      {before.played > 0 && <div className="flex flex-col gap-1">
        <span className="flex items-center gap-1.5 text-xs text-slate-300 sm:text-sm">
          <span className="size-2 rounded-sm bg-[#768eb4]" />{t.previous} {before.played}
        </span>
        <strong className="text-3xl font-semibold text-slate-200 sm:text-5xl">{display(before)}</strong>
      </div>}
      <div className="flex flex-col gap-1">
        <span className="flex items-center gap-1.5 text-xs text-sky-200 sm:text-sm">
          <span className="size-2 rounded-sm bg-sky-300" />{t.recent} {now.played}
        </span>
        <strong className="text-3xl font-semibold text-sky-200 sm:text-5xl">{display(now)}
          {change !== null && <span className="ml-2 text-lg text-amber-200 sm:text-2xl">{signed(change)}</span>}
        </strong>
      </div>
      <p className="text-xs text-slate-300 sm:ml-auto sm:text-sm">{t.coverage}: {before.covered + now.covered}/{sample.length}</p>
    </div>
    <Timeline key={threatParams(filters).toString()} lang={lang} active={active} sample={sample} ceiling={ceiling} />
  </section>;
}

function Breakdown({ report: { rows, filters, active, thirdSources }, lang }: Panel) {
  const t = labels[lang];
  return <section className="mt-6">
    <table className="w-full table-fixed text-right text-xs sm:text-sm">
      <thead><tr className="text-slate-300">
        <th scope="col" className="w-[38%] py-2 text-left font-medium">{t.metric}</th>
        <th scope="col" className="font-medium">{t.previous}</th>
        <th scope="col" className="font-medium">{t.recent}</th>
        <th scope="col" className="w-[10%] font-medium">Δ</th>
        <th scope="col" className="w-[19%] font-medium">{t.total}</th>
      </tr></thead>
      <tbody>{rows.map(row => <tr key={row.key} className={'border-t border-white/10 ' + (row.key === active.key ? 'bg-sky-300/10 text-sky-200' : '')}>
        <th scope="row" className="text-left font-medium">
          <Link prefetch={false} scroll={false} aria-current={row.key === active.key} href={threatHref(lang, { ...filters, metric: row.key })}
            className="flex min-h-12 flex-col justify-center py-2 pr-1 hover:underline">
            {t[row.key]}<span className="text-[11px] font-normal text-slate-300">{sourceLabel(row.key, thirdSources.overall)}</span>
          </Link>
        </th>
        <td>{display(row.before)}</td><td className="font-semibold">{display(row.now)}</td>
        <td>{signed(row.change)}</td>
        <td>{row.overall.total ?? '–'}<span className="block text-[11px] text-slate-300">{row.overall.covered}/{row.overall.played}</span></td>
      </tr>)}</tbody>
    </table>
    <p className="mt-2 text-sm leading-relaxed text-slate-300">{t.compare} {t.total} · {t.coverage}: {active.overall.covered}/{active.overall.played} {t.games}.</p>
  </section>;
}

function Matches({ report: { sample, active }, lang }: Panel) {
  const t = labels[lang];
  return <section className="mt-7">
    <h2 className="mb-2 text-xl font-semibold">{t.matches} · {t[active.key]}</h2>
    <ol>{sample.toReversed().map(game => {
      const source = matchSource(game, active.key);
      return <li key={game.id} className="flex items-center gap-3 border-t border-white/10 text-sm">
        <Link className="flex min-h-14 grow items-center gap-3 hover:underline" prefetch={false} href={gameHref(game.id, lang)}>
          <TeamCrest team={game.opponent} size={24} />
          <span>{teamName(game.opponent, lang)} <span className="text-slate-300">{game.score?.replace('-', '–')}</span>
            <span className="block text-xs text-slate-300">{gameDate(game.date, lang, true)}{game.minutes !== null && ' · ' + game.minutes + '′'}</span>
          </span>
        </Link>
        {source && <a className="shrink-0 py-3 text-xs text-sky-200 hover:underline" href={source.url}>{source.name} ↗</a>}
        <strong className="w-7 text-right">{game.values[active.key] ?? '–'}</strong>
      </li>;
    })}</ol>
    <h2 className="mt-5 font-semibold">{t.source}</h2>
    <p className="mt-1 text-sm leading-relaxed text-slate-300">{t.note}</p>
    <Link className="mt-2 inline-block py-2 text-sm font-medium text-sky-200 hover:underline" href={localizedPath('/matches', lang) ?? '/matches'}>{t.archive} →</Link>
  </section>;
}

export default async function ThreatPage({ searchParams, lang }: Props & { lang: SiteLanguage }) {
  const report = await readReport(searchParams);
  const t = labels[lang];
  const url = report && shareUrl(threatPath(lang), threatParams(report.filters));
  return <main lang={languageTag[lang]} className="mx-auto max-w-5xl px-4 pt-6 pb-16 tabular-nums text-white sm:px-6 sm:pt-8">
    <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
      <div><p className="mb-1 text-sm font-medium text-sky-200">Lamine Yamal</p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-4xl">{t.title}</h1></div>
      {url && report && <PlayActions key={url} locale={lang} url={url} image={versionedChart(threatImage(lang, report.filters, true), report)}
        filename={'lamine-yamal-threat-' + report.filters.metric + '.png'} />}
    </header>
    {report ? <>
      <Controls report={report} lang={lang} />
      <Diagram report={report} lang={lang} />
      <Breakdown report={report} lang={lang} />
      <Matches report={report} lang={lang} />
    </> : <p>{t.empty}</p>}
  </main>;
}
