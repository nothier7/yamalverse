'use client';

import { useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import TeamCrest from '../components/TeamCrest';
import { bigGameExplorer, bigGameSearch } from '../lib/bigGameExplorer';
import { FilterLink } from './filterNavigation';
import SeasonComparison from './SeasonComparison';
import PerformanceComparison from './PerformanceComparison';
import ShareBigGames from './ShareBigGames';
import Link from 'next/link';
import MatchEvents from '../components/MatchEvents';
import RatingBadge from '../components/RatingBadge';
import { roundEs } from '../lib/locale';
import { competitionName, teamName } from '../lib/footballNames';
import { languageTag, type SiteLanguage } from '../lib/siteLanguages';
import { gameDate, gameHref } from '../localizedGames/matchText';
import { roundName } from '../localizedGames/round';
import { statsText } from '../lib/bigGamesText';
import { logText } from './logText';
import { methodText } from './methodText';
import { bigGameParams, bigGamesPath, bigGameRecordUrl, type BigGameEntry, type RankThreshold } from '../lib/bigGames';
import { positiveInteger } from '../lib/matchArchive';
import { readMatchScore } from '../lib/matchSummary';
import BigGameFilters from './BigGameFilters';
import { SharedLink, useSharedSearch } from '../components/SharedLink';

const PAGE_SIZE = 20;
const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300';
const PAGE_LINK = `inline-flex min-h-11 items-center gap-1 rounded-md px-2.5 text-sm font-medium text-slate-300 hover:bg-white/10 ${FOCUS}`;

function stageName(stage: string, locale: SiteLanguage) {
  if (locale === 'en') return stage;
  if (locale === 'es') return roundEs(stage);
  return roundName(stage, locale);
}

function pageHref(params: URLSearchParams, page: number, locale: SiteLanguage) {
  const next = new URLSearchParams(params);
  if (page > 1) next.set('page', String(page));
  return `${bigGamesPath(locale)}${next.size ? `?${next}` : ''}#big-game-results`;
}

function MatchRow({ entry, cutoff, locale }: { entry: BigGameEntry; cutoff: RankThreshold; locale: SiteLanguage }) {
  const { match, knockout, rank } = entry;
  const score = readMatchScore(match.result_score);
  const edition = locale !== 'en' && rank?.system === 'FIFA' ? gameDate(rank.edition, locale, true) : rank?.edition;
  return (
    <li className="grid min-w-0 grid-cols-[minmax(0,1fr)_2.25rem] items-center gap-x-3 gap-y-2 px-3 py-3.5 sm:grid-cols-[minmax(0,1fr)_auto_2.25rem] sm:gap-x-4 sm:px-4">
      <div className="min-w-0">
        <p className="flex flex-wrap gap-x-2 text-xs text-slate-400">
          <time dateTime={match.date}>{gameDate(match.date, locale, true)}</time>
          {match.competition ? <span>{competitionName(match.competition, locale)}</span> : null}
        </p>
        <Link href={gameHref(match.id, locale)} prefetch={false}
          className={`mt-1 inline-flex flex-wrap items-center gap-x-1.5 gap-y-1 rounded-sm text-sm font-semibold text-white hover:text-indigo-200 hover:underline ${FOCUS}`}>
          <span className="inline-flex items-center gap-1"><TeamCrest team={match.team} />{locale === 'en' && !match.team ? 'Unknown team' : teamName(match.team, locale)}</span>
          <span className="tabular-nums">{score ? `${score.teamScore}–${score.opponentScore}` : match.result_score ?? 'vs'}</span>
          <span className="inline-flex items-center gap-1"><TeamCrest team={match.opponent} />{locale === 'en' && !match.opponent ? 'Unknown opponent' : teamName(match.opponent, locale)}</span>
          <ArrowRight aria-hidden="true" className="size-3 shrink-0 self-center text-indigo-300" />
          <span className="sr-only">{logText[locale].stats}</span>
        </Link>
        <div className="mt-1.5 flex flex-wrap gap-1.5 text-xs">
          {knockout ? <span className="rounded bg-amber-300/10 px-1.5 py-1 font-medium text-amber-200">{stageName(knockout, locale)}</span> : null}
          {rank && rank.rank <= cutoff ? (
            <a href={rank.source} target="_blank" rel="noreferrer"
              className={`inline-flex items-center gap-1 rounded bg-teal-300/10 px-1.5 py-1 font-medium text-teal-200 hover:underline ${FOCUS}`}
              title={edition}
              aria-label={{
                en: rank.system + ' rank ' + rank.rank + ', ' + edition + ' ranking source',
                es: 'Fuente: puesto ' + rank.rank + ' en el ranking ' + rank.system + ' (' + edition + ')',
                fr: 'Source : position ' + rank.rank + ' au classement ' + rank.system + ' (' + edition + ')',
                pt: 'Fonte: posição ' + rank.rank + ' no ranking da ' + rank.system + ' (' + edition + ')',
                ca: 'Font: posició ' + rank.rank + ' al rànquing ' + rank.system + ' (' + edition + ')',
              }[locale]}>
              {rank.system} #{rank.rank} <ArrowUpRight aria-hidden="true" className="size-3" />
            </a>
          ) : null}
        </div>
      </div>
      <MatchEvents locale={locale} match={match} showCards={false} className="col-start-1 sm:col-start-2 sm:row-start-1" />
      <div className="col-start-2 row-span-2 row-start-1 sm:col-start-3 sm:row-span-1">
        <RatingBadge locale={locale} rating={match.rating} />
      </div>
    </li>
  );
}

type Props = { entries: BigGameEntry[]; locale: SiteLanguage };

export default function BigGamesView({ shared, ...props }: Props & { shared?: boolean }) {
  const params = useSearchParams();
  const search = useSharedSearch();
  if (shared && search === null) {
    return <SharedLink kind="big-games" locale={props.locale} path={bigGamesPath(props.locale)}/>;
  }
  return <Results {...props} search={shared && search !== null ? search : params.toString()}/>;
}

function Results({ entries, locale, search }: Props & { search: string }) {
  const params = useMemo(() => bigGameSearch(search), [search]);
  const report = useMemo(() => bigGameExplorer(entries, params, locale), [entries, params, locale]);
  const text = logText[locale];
  const stats = statsText[locale];
  const method = methodText[locale];
  const decimal = new Intl.NumberFormat(languageTag[locale], { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const { filters, options, qualifying, rankedCounts, totals, ratings, card, comparison } = report;
  const { scope, active, cutoff, query } = filters;
  const preserved = bigGameParams(filters);
  const seasonParams = comparison?.expanded ? {
    season: comparison.sides[0].name, against: comparison.sides[1].name, sample: comparison.sample,
  } : null;
  if (seasonParams) for (const [key, value] of Object.entries(seasonParams)) preserved.set(key, value);
  const pages = Math.max(1, Math.ceil(qualifying.length / PAGE_SIZE));
  const page = Math.min(pages, positiveInteger(params.get('page')) ?? 1);
  const shown = qualifying.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const through = qualifying[0]?.match.date;
  const team = active.kind === 'season' || scope === 'Club' ? teamName('Barcelona', locale)
    : active.kind === 'year' || scope === 'International' ? teamName('Spain', locale) : text.both;
  const metrics = [
    [stats.appearances, totals.appearances], [stats.goals, totals.goals], [stats.assists, totals.assists],
    [stats.minutes, totals.minutes?.toLocaleString(languageTag[locale])],
    [stats.per90, totals.per90 === null ? null : decimal.format(totals.per90)],
    [stats.rating, ratings.average === null ? null : decimal.format(ratings.average)],
  ] as const;

  return (
    <>
      <section aria-labelledby="big-game-totals" className="mb-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 id="big-game-totals" className="text-sm font-medium text-indigo-200 [overflow-wrap:anywhere] sm:text-base">
              {team}{active.kind !== 'all' && ` · ${active.value}`}{query && ` · ${stats.search}: “${query}”`}
              <span className="sr-only"> · {text.totals}</span>
            </h2>
            <p className="mt-0.5 text-sm text-slate-300">{card?.criteria ?? text.empty}</p>
          </div>
          {card && through && <ShareBigGames locale={locale} key={preserved.toString()} card={card} record={{ url: bigGameRecordUrl(filters, locale), through }} />}
        </div>
        <dl className="mt-3 grid grid-cols-3 gap-y-4 border-y border-white/15 py-4 text-center sm:grid-cols-6 sm:py-5">
          {metrics.map(([name, value]) => (
            <div key={name} className="border-s border-white/10 first:border-s-0 max-sm:nth-4:border-s-0">
              <dt className="text-xs text-slate-300 sm:text-sm">{name}</dt>
              <dd className="mt-1 text-2xl font-semibold tracking-tight text-white tabular-nums sm:text-3xl">
                {value ?? <><span aria-hidden="true">–</span><span className="sr-only">{text.unknown}</span></>}
              </dd>
            </div>
          ))}
        </dl>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-slate-300">
          {through && (
            <>
              <span>{stats.through} <time dateTime={through}>{gameDate(through, locale, true)}</time></span>
              <span>{ratings.count} {text.of} {totals.appearances} {{
                en: 'rated', es: 'con nota', fr: 'avec une note', pt: 'com nota', ca: 'amb nota',
              }[locale]}</span>
            </>
          )}
          {preserved.size > 0 && <FilterLink href={bigGamesPath(locale)} className={`font-medium text-indigo-200 hover:underline ${FOCUS}`}>{text.reset}</FilterLink>}
        </div>
      </section>

      <BigGameFilters locale={locale} key={preserved.toString()} filters={filters} options={options} rankedCounts={rankedCounts}
        seasonParams={seasonParams} />

      {comparison && <SeasonComparison key={comparison.href} model={comparison} locale={locale} />}

      {card && <PerformanceComparison report={report} locale={locale} />}

      <section id="big-game-results" aria-labelledby="big-match-log" className="scroll-mt-20 overflow-hidden rounded-xl border border-white/10 bg-slate-950/50">
        <div className="flex items-center justify-between gap-2 border-b border-white/10 px-3 py-3 sm:px-4">
          <h2 id="big-match-log" className="font-semibold text-white">{text.history}</h2>
          <a href="#big-game-method" className={`text-xs text-indigo-200 hover:underline ${FOCUS}`}>{text.criteria}</a>
        </div>
        {shown.length ? <ol className="divide-y divide-white/10">{shown.map((entry) => <MatchRow locale={locale} key={entry.match.id} entry={entry} cutoff={cutoff} />)}</ol>
          : <p className="px-4 py-6 text-sm text-slate-300">{text.retry}</p>}
        {pages > 1 ? (
          <nav aria-label={text.pages} className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-3 py-3 sm:px-4">
            <span className="text-xs tabular-nums text-slate-400">{text.page} {page} {text.of} {pages}</span>
            <span className="flex gap-2">
              {page > 1 ? <FilterLink className={PAGE_LINK} href={pageHref(preserved, page - 1, locale)}>
                <ChevronLeft aria-hidden="true" className="size-4" /> {text.previous}
              </FilterLink> : null}
              {page < pages ? <FilterLink className={PAGE_LINK} href={pageHref(preserved, page + 1, locale)}>
                {text.next} <ChevronRight aria-hidden="true" className="size-4" />
              </FilterLink> : null}
            </span>
          </nav>
        ) : null}
      </section>

      <section aria-labelledby="big-game-method" className="mt-6 text-sm leading-relaxed text-slate-300">
        <h2 id="big-game-method" className="scroll-mt-20 font-semibold text-white">{method.title}</h2>
        <p className="mt-2">{method.explain}</p>
        <p className="mt-2">
          {method.club} <a className="text-indigo-200 underline" href="https://www.uefa.com/nationalassociations/uefarankings/club/">{method.uefa}</a> {method.seasons}{' '}
          {method.national} <a className="text-indigo-200 underline" href="https://inside.fifa.com/fifa-rankings/world-ranking/men">{method.fifa}</a> {method.ranks}
        </p>
      </section>
    </>
  );
}
