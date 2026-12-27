import { versionedChart } from '../../lib/chartCache';
import Link from 'next/link';
import ReportSelection from '../../components/ReportSelection';
import TeamCrest from '../../components/TeamCrest';
import { shareUrl } from '../../lib/engagement';
import { competitionName, teamName } from '../../lib/footballNames';
import { lineHref, lineImage, lineParams, linePath, type LineReport } from '../../lib/lineBreaking';
import { languageTag, localizedPath, type SiteLanguage } from '../../lib/siteLanguages';
import { cardText, gameDate, gameHref } from '../../localizedGames/matchText';
import { labels } from '../../pitch-maps/labels';
import PlayActions from '../../playmaking/PlayActions';
import Filter from '../../shooting/Filter';
import { context } from '../../shooting/labels';
import { readReport, type Props } from './data';
import { metrics, names, scope } from './labels';

const link = 'text-sm font-medium text-sky-200 hover:underline';
type Panel = { report: LineReport; locale: SiteLanguage };

function Comparison({ report, locale }: Panel) {
  const { bars, filters, selected } = report;
  const t = names[locale];
  if (!report.summary.covered) return <p role="status" className="py-10 text-center text-slate-300">{t.missing}</p>;
  return <>
    <h3 className="mt-5 text-sm font-medium">{selected ? t.compare : t.high}</h3>
    {selected && <p className="mt-1 text-xs text-slate-300">{context(report, locale)}</p>}
    <div className="mt-2 divide-y divide-white/10">
      {bars.map(({ game, passes }) => {
        const active = filters.fixture === game.id;
        const highlight = active || (!selected && passes === bars[0].passes);
        return <Link key={game.id} prefetch={false} scroll={false} aria-current={active ? 'true' : undefined}
          href={lineHref(locale, { ...filters, fixture: active ? null : game.id })}
          className="group grid min-h-16 grid-cols-[44%_1fr_2ch] items-center gap-3 py-2 hover:bg-white/5 sm:grid-cols-[14rem_1fr_3ch]">
          <div className="flex items-center gap-3">
            <TeamCrest team={game.opponent ?? ''} size={26} className="hidden sm:block" />
            <div>
              <p className="text-sm font-semibold group-hover:underline">{teamName(game.opponent ?? '', locale)}</p>
              <time className="block text-xs text-slate-300" dateTime={game.date}>{gameDate(game.date, locale, true)}</time>
            </div>
          </div>
          <div aria-hidden className="h-3 overflow-hidden rounded-sm bg-[#222f50] sm:h-4">
            <div className={'h-full rounded-sm ' + (highlight ? 'bg-[#ffce7a]' : 'bg-[#81dafa]')}
              style={{ width: passes * 100 / Math.max(1, bars[0].passes) + '%' }} />
          </div>
          <strong className={'text-right text-lg ' + (highlight ? 'text-[#ffce7a]' : '')}>{passes}</strong>
        </Link>;
      })}
    </div>
  </>;
}

function MatchLog({ report, locale }: Panel) {
  const { entries, selected, filters } = report;
  const c = labels[locale];
  const shown = selected ? [selected] : entries.toReversed();
  const row = 'grid grid-cols-[1fr_3rem_3rem] items-center gap-2 sm:grid-cols-[1fr_6rem_6rem]';
  function renderEntry({ game, passes, url, minutes, context }: typeof shown[number]) {
    return <li key={game.id} className={row + ' border-t border-white/10 py-3 text-sm'}>
      <div>
        <Link className={link} prefetch={false} href={gameHref(game.id, locale)}>
          {teamName(game.opponent ?? '', locale)} · {game.result_score} ↗
        </Link>
        <div className="mt-1 text-xs text-slate-300">
          {gameDate(game.date, locale, true)} · {competitionName(game.competition ?? '', locale)}
          {url && <> · <a href={url} className="hover:underline">FotMob ↗</a></>}
        </div>
        {context && <p className="mt-1 text-xs text-slate-300">{c.delivery}: {context.passes_completed}/{context.passes_attempted}</p>}
      </div>
      <span className="text-right text-slate-300">{minutes === null ? '–' : minutes + '′'}</span>
      {passes === null ? <span className="text-right">–</span> :
        <Link className="flex min-h-11 items-center justify-end font-semibold text-sky-200 hover:underline"
          aria-label={teamName(game.opponent ?? '', locale) + ' · ' + names[locale].title + ': ' + passes}
          href={lineHref(locale, { ...filters, fixture: selected ? null : game.id })} prefetch={false}>{passes}</Link>}
    </li>;
  }
  return <section className="mt-7">
    <div className={row + ' pb-3 text-sm'}>
      <h2 className="text-xl font-semibold">{selected ? cardText[locale].details : c.matches}</h2>
      <span className="text-right">Min</span><span className="text-right">{c.total}</span>
    </div>
    <ul>{shown.slice(0, 8).map(renderEntry)}</ul>
    {shown.length > 8 && <details>
      <summary className="cursor-pointer py-3 text-sm font-medium text-sky-200">{c.more} ({shown.length})</summary>
      <ul>{shown.slice(8).map(renderEntry)}</ul>
    </details>}
  </section>;
}

function Results({ report, locale }: Panel) {
  const { filters, entries, selected } = report;
  const t = names[locale], c = labels[locale];
  const url = shareUrl(localizedPath(linePath, locale) ?? linePath, lineParams(filters));
  return <>
    <ReportSelection report={report} locale={locale} href={options => lineHref(locale, { ...options, fixture: null })} />
    <section className="mt-4 rounded-2xl border border-white/10 bg-[#0b1330] p-3 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="w-full sm:max-w-sm">
          <Filter label={c.match} value={lineHref(locale, filters)} choices={[
            { name: c.allGames + ' (' + entries.length + ')', href: lineHref(locale, { ...filters, fixture: null }) },
            ...entries.toReversed().map(({ game, passes }) => ({
              name: gameDate(game.date, locale, true) + ' · ' + teamName(game.opponent ?? '', locale) + ' · ' + (passes ?? '–'),
              href: lineHref(locale, { ...filters, fixture: game.id }),
            })),
          ]} />
        </div>
        {report.summary.covered > 0 && <PlayActions key={url} locale={locale} url={url}
          image={versionedChart(lineImage(locale, filters, true), report)} filename={'lamine-yamal-line-breaking' + (selected ? '-' + selected.game.id : '') + '.png'} />}
      </div>
      <h2 className="mt-5 text-sm font-semibold sm:text-base">{scope(report, locale)}</h2>
      <dl className="mt-4 grid grid-cols-2 gap-4 border-b border-white/10 pb-4 sm:grid-cols-[1.6fr_1fr_1fr_1.2fr]">
        {metrics(report, locale).map(({ label, value }, i) => <div key={label} className="flex flex-col-reverse justify-end">
          <dt className="mt-1 text-xs text-slate-300 sm:text-sm">{label}</dt>
          <dd className={'text-3xl font-semibold tracking-tight sm:text-4xl ' + (i ? '' : 'text-[#ffce7a]')}>{value}</dd>
        </div>)}
      </dl>
      <Comparison report={report} locale={locale} />
      <p className="mt-3 border-t border-white/10 pt-4 text-sm leading-relaxed text-slate-300">{t.note}</p>
    </section>
    <MatchLog report={report} locale={locale} />
  </>;
}

export default async function Report({ locale, searchParams }: Props & { locale: SiteLanguage }) {
  const report = await readReport(searchParams);
  const t = names[locale];
  return <main lang={languageTag[locale]} className="mx-auto w-full max-w-5xl px-4 pt-6 pb-16 text-white tabular-nums sm:px-6 sm:pt-8">
    <h1 className="text-2xl font-semibold tracking-tight sm:text-4xl">Lamine Yamal · {t.title}</h1>
    {report ? <Results report={report} locale={locale} /> : <p role="alert">{t.missing}</p>}
    <nav className="mt-7 flex flex-wrap gap-5">
      <Link className={link} href={localizedPath('/passing', locale) ?? '/passing'}>{t.passing} →</Link>
      <Link className={link} href={(localizedPath('/pitch-maps', locale) ?? '/pitch-maps') + '?metric=delivery'}>{labels[locale].delivery} →</Link>
    </nav>
  </main>;
}
