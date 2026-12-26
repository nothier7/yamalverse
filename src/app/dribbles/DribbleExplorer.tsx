'use client';

import { ArrowRight, ChevronRight } from 'lucide-react';
import TeamCrest from '../components/TeamCrest';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useMemo } from 'react';
import { dribblesByCompetition, rankDribblingMatches, summarizeDribbles, type DribbleMatch } from '../lib/dribbles';
import { getArchiveOptions, matchScope, readArchiveFilters } from '../lib/matchArchive';
import { readMatchScore } from '../lib/matchSummary';
import { competitionName, teamName } from '../lib/footballNames';
import { selectProgressionMatches } from '../lib/progression';
import { languageTag, type SiteLanguage } from '../lib/siteLanguages';
import { cardText, gameDate, gameHref } from '../localizedGames/matchText';
import type { ExplorerText } from './copy';

const METRICS = ['completed', 'attempted', 'successRate', 'per90'] as const;
type DribbleMetric = typeof METRICS[number];
type Labels = { locale: SiteLanguage; text: ExplorerText };
const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300';
const SELECT = `min-h-11 min-w-0 max-w-full rounded-lg border border-white/10 bg-slate-950/65 px-3 text-sm text-slate-100 scheme-dark ${FOCUS}`;
const SURFACE = 'min-w-0 overflow-hidden rounded-xl border border-white/10 bg-slate-950/50';
const PAGE_SIZE = 12;

function statFormatter(locale: SiteLanguage) {
  const lang = languageTag[locale];
  const number = new Intl.NumberFormat(lang, { maximumFractionDigits: 0 });
  const rate = new Intl.NumberFormat(lang, { maximumFractionDigits: 2 });
  const percent = new Intl.NumberFormat(lang, { style: 'percent', maximumFractionDigits: 1 });
  return (kind: DribbleMetric, value: number | null) => {
    if (value === null) return '–';
    if (kind === 'successRate') return percent.format(value);
    return (kind === 'per90' ? rate : number).format(value);
  };
}

function changeQuery(changes: Record<string, string>) {
  const url = new URL(window.location.href);
  url.searchParams.delete('page');
  for (const [key, value] of Object.entries(changes)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
}

function DribbleMatchRow({ row, locale, text: t }: Labels & { row: ReturnType<typeof rankDribblingMatches>[number] }) {
  const { match, rank, completed, attempted } = row;
  const score = readMatchScore(match.result_score);
  const opponent = match.opponent ? teamName(match.opponent, locale) : t.opponent;
  return (
    <li>
      <Link href={gameHref(match.id, locale)} prefetch={false}
        className="grid grid-cols-[1.45rem_minmax(0,1fr)_4.5rem_0.875rem] items-center gap-2 px-3 py-3 text-sm hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-indigo-300 sm:gap-3 sm:px-4">
        <span className="text-xs tabular-nums text-slate-400">
          <span className="sr-only">{t.rank} </span>{rank}
        </span>
        <div className="min-w-0">
          <p className="flex items-center gap-2 wrap-anywhere font-semibold leading-tight text-white">
            <TeamCrest team={match.opponent} size={20} /> {t.versus} {opponent}
          </p>
          <p className="mt-1 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-xs leading-tight text-slate-400">
            <time dateTime={match.date}>{gameDate(match.date, locale, true)}</time>
            {match.competition ? <span>· {competitionName(match.competition, locale)}</span> : null}
          </p>
          <p className="mt-1 text-xs leading-tight text-slate-300 tabular-nums">
            {match.team ? teamName(match.team, locale) : t.unknownTeam} {score ? `${score.teamScore}–${score.opponentScore}` : match.result_score ?? t.noScore}
          </p>
        </div>
        <span className="text-right font-semibold tabular-nums whitespace-nowrap text-teal-200">
          <span className="sr-only">{t.completed}: </span><span className="text-base">{completed}</span>
          <span aria-hidden="true" className="text-slate-400"> / </span>
          <span className="sr-only">, {t.attempted}: </span>
          <span className="text-xs font-normal text-slate-300">{attempted}</span>
        </span>
        <ChevronRight aria-hidden="true" className="size-3.5 text-slate-400" />
        <span className="sr-only">{cardText[locale].details}</span>
      </Link>
    </li>
  );
}

export default function DribbleExplorer({ matches, locale, text: t }: Labels & { matches: DribbleMatch[] }) {
  const formatStat = useMemo(() => statFormatter(locale), [locale]);
  const short = { completed: t.won, attempted: t.tries, successRate: '%', per90: '/90' };
  const teams = [
    { value: '', label: t.all },
    { value: 'club', label: teamName('Barcelona', locale) },
    { value: 'international', label: teamName('Spain', locale) },
  ];
  const params = useSearchParams();
  const scope = matchScope(params.get('team'));
  const options = useMemo(() => getArchiveOptions(matches, scope), [matches, scope]);
  const { period, competition, page } = readArchiveFilters(params, options);
  const scopedMatches = selectProgressionMatches(
    scope === 'all' ? matches : matches.filter(({ type }) => type === scope),
    { period, competitions: [] },
  );
  const summary = summarizeDribbles(scopedMatches);
  const breakdown = dribblesByCompetition(scopedMatches);
  const ranking = rankDribblingMatches(competition
    ? scopedMatches.filter((match) => match.competition === competition)
    : scopedMatches);
  const visible = ranking.slice(0, page * PAGE_SIZE);
  const periodKey = period.kind === 'all' ? '' : `${period.kind}:${period.value}`;
  const trend = new URLSearchParams({ view: 'form', metric: 'dribbles' });
  if (period.kind === 'all') trend.set('period', 'all');
  else trend.set(period.kind, String(period.value));
  if (competition) trend.set('comp', competition);

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2 sm:gap-3">
        <div role="group" aria-label={t.team} className="flex flex-wrap gap-1 rounded-lg border border-white/10 bg-slate-950/55 p-1">
          {teams.map(({ value, label }) => (
            <button key={value} type="button" aria-pressed={matchScope(value) === scope}
              onClick={() => {
                const next = getArchiveOptions(matches, matchScope(value));
                changeQuery({
                  team: value, competition: '',
                  season: period.kind === 'season' && next.seasons.includes(period.value) ? period.value : '',
                  year: period.kind === 'year' && next.years.includes(period.value) ? String(period.value) : '',
                });
              }}
              className={`min-h-9 rounded-md px-2.5 text-xs font-medium text-slate-300 hover:bg-white/10 aria-pressed:bg-indigo-300/15 aria-pressed:text-indigo-100 sm:text-sm ${FOCUS}`}>
              {label}
            </button>
          ))}
        </div>
        <select aria-label={t.period} value={periodKey} className={SELECT}
          onChange={(event) => {
            const [kind, value = ''] = event.target.value.split(':');
            changeQuery({ season: kind === 'season' ? value : '', year: kind === 'year' ? value : '', competition: '' });
          }}>
          <option value="">{t.career}</option>
          {options.seasons.length ? (
            <optgroup label={t.seasons}>
              {options.seasons.map((season) => <option key={season} value={`season:${season}`}>{season}</option>)}
            </optgroup>
          ) : null}
          {options.years.length ? (
            <optgroup label={t.years}>
              {options.years.map((year) => <option key={year} value={`year:${year}`}>{year}</option>)}
            </optgroup>
          ) : null}
        </select>
      </div>

      <section aria-labelledby="dribble-summary" className={`${SURFACE} mb-4`}>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-white/10 px-3 py-3 sm:px-4">
          <div>
            <h2 id="dribble-summary" className="font-semibold text-white">{t.totals}</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              {t.recorded}: {summary.recorded}/{scopedMatches.length}
              {summary.withMinutes !== summary.recorded ? ` · ${t.timed}: ${summary.withMinutes}` : ''}
            </p>
          </div>
          <Link href={`/progression?${trend}`} hrefLang="en" className={`inline-flex items-center gap-1 rounded-sm py-1 text-xs font-medium text-indigo-200 hover:underline ${FOCUS}`}>
            {t.trend} <ArrowRight aria-hidden="true" className="size-3.5" />
          </Link>
        </div>
        <dl className="grid grid-cols-2 text-center sm:grid-cols-4">
          {METRICS.map((key, index) => (
            <div key={key} className={`px-2 py-2.5 sm:py-4 ${index > 0 ? 'sm:border-l sm:border-white/10' : ''} ${index % 2 ? 'border-l border-white/10' : ''} ${index >= 2 ? 'border-t border-white/10 sm:border-t-0' : ''}`}>
              <dt className="text-xs text-slate-400">{t[key]}</dt>
              <dd className={`mt-0.5 text-xl font-semibold tabular-nums sm:text-2xl ${key === 'completed' ? 'text-teal-200' : 'text-white'}`}>
                {formatStat(key, summary[key])}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
        <section aria-labelledby="dribble-games" className={SURFACE}>
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-3 sm:px-4">
            <div>
              <h2 id="dribble-games" className="font-semibold text-white">{t.best}</h2>
              <p className="mt-0.5 text-xs text-slate-400">{t.order}</p>
            </div>
            <select aria-label={t.filter} className={SELECT} value={competition}
              onChange={(event) => changeQuery({ competition: event.target.value })}>
              <option value="">{t.allCompetitions}</option>
              {options.competitions.map((value) => <option key={value} value={value}>{competitionName(value, locale)}</option>)}
            </select>
          </div>
          {ranking.length ? (
            <>
              <div aria-hidden="true" className="flex justify-between border-y border-white/10 bg-white/[0.035] px-3 py-2 text-xs text-slate-400 sm:px-4">
                <span>{t.match}</span><span>{t.completed} / {t.attempted}</span>
              </div>
              <ol aria-label={t.list} className="divide-y divide-white/10">
                {visible.map((row) => <DribbleMatchRow key={row.match.id} row={row} locale={locale} text={t} />)}
              </ol>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-3 py-3 sm:px-4">
                <p role="status" className="text-xs tabular-nums text-slate-400">{t.visible}: {visible.length}/{ranking.length}</p>
                {visible.length < ranking.length ? (
                  <button type="button" className={`min-h-9 rounded-md border border-white/10 px-3 text-xs font-medium text-indigo-200 hover:bg-white/10 ${FOCUS}`}
                    onClick={() => changeQuery({ page: String(page + 1) })}>{t.more}</button>
                ) : null}
              </div>
            </>
          ) : (
            <p className="border-t border-white/10 px-4 py-6 text-sm text-slate-300">{t.noAttempts}</p>
          )}
        </section>

        <section aria-labelledby="dribble-competitions" className={SURFACE}>
          <div className="px-3 py-3 sm:px-4">
            <h2 id="dribble-competitions" className="font-semibold text-white">{t.breakdown}</h2>
            <p className="mt-0.5 text-xs text-slate-400">{t.note}</p>
          </div>
          {breakdown.length ? (
            <table className="w-full table-fixed border-collapse text-xs tabular-nums sm:text-sm">
              <thead className="border-y border-white/10 bg-white/[0.035] text-slate-400">
                <tr>
                  <th scope="col" className="px-3 py-2 text-left font-medium sm:px-4">{t.competition}</th>
                  {METRICS.map((key) => (
                    <th key={key} scope="col" className="w-11 px-0.5 py-2 text-center font-medium sm:w-14">
                      <span aria-hidden="true">{short[key]}</span><span className="sr-only">{t[key]}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {breakdown.map((row) => (
                  <tr key={row.competition ?? 'unknown'}>
                    <th scope="row" className="wrap-anywhere px-3 py-2.5 text-left font-medium text-slate-100 sm:px-4">
                      {row.competition ? competitionName(row.competition, locale) : t.unknown}
                    </th>
                    {METRICS.map((key) => (
                      <td key={key} className={`px-0.5 py-2.5 text-center text-[11px] sm:text-sm ${key === 'completed' ? 'font-semibold text-teal-200' : 'text-slate-300'}`}>
                        {formatStat(key, row[key])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p className="border-t border-white/10 px-4 py-5 text-sm text-slate-300">{t.empty}</p>}
        </section>
      </div>
    </>
  );
}
