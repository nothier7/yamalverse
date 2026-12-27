'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import ShareBigGames from '../big-games/ShareBigGames';
import RecordOverview from '../components/RecordOverview';
import TeamCrest from '../components/TeamCrest';
import { outcomeEs } from '../lib/archiveEs';
import type { BigGameCard } from '../lib/bigGameCard';
import { recordGroupName, recordQuery, recordSummary, recordView, splitName, stageLabel, type RecordMatch, type RecordPage, type Split } from '../lib/competitionRecords';
import { shareUrl, track } from '../lib/engagement';
import { competitionEs, dateEs, localeAlternates, teamEs, type Locale } from '../lib/locale';
import { formatMatchDate, getMatchOutcome, matchHref } from '../lib/matchSummary';
import { profileForOpponent } from '../lib/opponents';
import { OpponentMatchRow } from '../opponents/ui/OpponentHistory';

const months = {
  en: new Intl.DateTimeFormat('en-GB', { month: 'short', year: '2-digit', timeZone: 'UTC' }),
  es: new Intl.DateTimeFormat('es-ES', { month: 'short', year: '2-digit', timeZone: 'UTC' }),
};

function FinalsRun({ matches, locale }: { matches: RecordMatch[]; locale: Locale }) {
  const es = locale === 'es';
  return (
    <section aria-label={es ? 'Finales en orden cronológico' : 'Finals, oldest first'} className="my-5 flex flex-wrap gap-y-3 border-y border-white/10 py-2 min-[340px]:gap-x-1">
      {matches.slice().reverse().map(match => {
        const outcome = es ? outcomeEs(match.result_outcome) : getMatchOutcome(match.result_outcome);
        const label = es
          ? `${dateEs(match.date, 'full')} · ${teamEs(match.team)} ${match.result_score ?? 'vs'} ${teamEs(match.opponent)} · ${outcome?.label ?? 'Resultado desconocido'}`
          : `${formatMatchDate(match.date, 'full')} · ${match.team} ${match.result_score ?? 'vs'} ${match.opponent} · ${outcome?.label ?? 'Result unknown'}`;
        return (
          <Link key={match.id} href={es ? '/es/partidos/' + match.id : matchHref(match.id)} prefetch={false} title={label} aria-label={label}
            className="grid min-w-10 flex-1 justify-items-center gap-2 rounded-lg py-2 hover:bg-white/10">
            <time dateTime={match.date} className="text-[11px] tabular-nums text-slate-300 sm:text-xs">{months[locale].format(new Date(match.date))}</time>
            <TeamCrest team={match.opponent} size={26} />
            <span className={`rounded px-2 py-1 text-xs font-semibold ${outcome?.className ?? ''}`}>{outcome?.code ?? '–'}</span>
          </Link>
        );
      })}
    </section>
  );
}

const STEP = 12;
const panel = 'min-w-0 overflow-hidden rounded-xl border border-white/10 bg-[#0d1332]';

type Props = { page: RecordPage; matches: RecordMatch[]; locale: Locale };

export default function RecordExplorer(props: Props) {
  return (
    <>
      {props.page.slug === 'finals' && <FinalsRun matches={props.matches} locale={props.locale} />}
      <Suspense fallback={<Explorer {...props} query={new URLSearchParams()} />}>
        <FilteredExplorer {...props} />
      </Suspense>
    </>
  );
}

function FilteredExplorer(props: Props) {
  const query = useSearchParams();
  return <Explorer {...props} query={query} />;
}

function Explorer({ page, matches, locale, query }: Props & { query: Pick<URLSearchParams, 'get'> }) {
  const es = locale === 'es';
  const [limit, setLimit] = useState(STEP);
  const { splits, split, groups, active, rows } = recordView(page, matches, query);
  const selected = active && recordGroupName(split, active, locale);
  const path = localeAlternates('/' + page.slug, locale).canonical;
  const url = shareUrl(path, recordQuery(page, split, active?.label));
  const { totals, ratings, results } = recordSummary(rows);
  const peak = Math.max(1, ...groups.map(group => group.contributions ?? 0));
  const card: BigGameCard = {
    kind: page.slug === 'finals' ? 'Finals' : page.slug === 'knockouts' ? 'Knockouts' : 'Competition',
    context: 'key' in page ? page.type === 'Club' ? 'Barcelona' : es ? 'España' : 'Spain'
      : selected && split === 'Competition' ? selected : es ? 'Todas las competiciones' : 'All competitions',
    criteria: selected ? `${splitName(split, locale)} · ${selected}` : es ? 'Toda la carrera' : 'Career',
    opponent: 'key' in page ? es ? competitionEs(page.key) : page.name : null, crest: null,
    ...totals, average: ratings.average, rated: ratings.count,
  };

  function select(next: Split, group?: string) {
    const params = recordQuery(page, next, group);
    if (page.slug === 'world-cup' || page.slug === 'champions-league' || page.slug === 'euros') {
      for (const key of page.slug === 'world-cup' ? ['fixture', 'metric', 'compare'] : ['fixture', 'metric']) {
        if (key === 'fixture' && group && (next === 'Season' || next === 'Year') && page.slug !== 'world-cup') continue;
        const value = query.get(key);
        if (value) params.set(key, value);
      }
    }
    window.history.replaceState(null, '', params.size ? path + '?' + params : path);
    track('filter');
    setLimit(STEP);
  }

  return (
    <>
      <div className="mt-6 flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold" aria-live="polite">
          {selected ?? (es ? 'Toda la carrera' : 'Career record')}
          {active && <button type="button" onClick={() => select(split)} className="ms-3 cursor-pointer py-2 text-sm font-medium text-indigo-200 hover:underline">{es ? 'Quitar filtro' : 'Reset'} ×</button>}
        </h2>
        <ShareBigGames card={card} locale={locale} record={rows[0] && { url, through: rows[0].date }} />
      </div>
      <RecordOverview locale={locale} totals={totals} results={results} ratings={ratings} />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className={`${panel} lg:col-start-2 lg:row-start-1`}>
          <div className="flex flex-wrap items-center gap-x-4 border-b border-white/10 px-4 text-sm">
            {splits.map(option => (
              <button type="button" key={option} onClick={() => select(option)}
                aria-pressed={split === option} className="cursor-pointer border-b-2 border-transparent py-3 font-medium text-slate-300 hover:text-white aria-pressed:border-indigo-300 aria-pressed:text-white">
                {splitName(option, locale)}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-4 px-4 py-3 text-xs text-slate-300">
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-sm bg-sky-300" />{es ? 'Goles' : 'Goals'}</span>
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-sm bg-rose-300" />{es ? 'Asistencias' : 'Assists'}</span>
            <span className="ms-auto">G+A</span>
          </div>
          <div className="divide-y divide-white/10">
            {groups.map(group => (
              <button type="button" key={group.label} aria-pressed={group === active}
                onClick={() => select(split, group === active ? undefined : group.label)} aria-controls="record-history"
                className="block w-full cursor-pointer px-4 py-3 text-left text-sm hover:bg-white/5 focus-visible:outline-offset-[-2px] aria-pressed:bg-indigo-300/15">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  {split === 'Team' && <TeamCrest team={group.label} size={18} />}
                  <span className="font-semibold">{recordGroupName(split, group, locale)}</span>
                  <span className="text-xs text-slate-300">{group.appearances} {es ? group.appearances === 1 ? 'partido' : 'partidos' : group.appearances === 1 ? 'game' : 'games'}</span>
                  <span className="ms-auto text-xs tabular-nums text-slate-300">{group.goals ?? '–'} G · {group.assists ?? '–'} A</span>
                  <span className="w-6 text-right font-semibold tabular-nums">{group.contributions ?? '–'}</span>
                </span>
                <span aria-hidden="true" className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-white/10">
                  {group.contributions !== null && <>
                    <span className="bg-sky-300" style={{ width: `${(group.goals ?? 0) * 100 / peak}%` }} />
                    <span className="bg-rose-300" style={{ width: `${(group.assists ?? 0) * 100 / peak}%` }} />
                  </>}
                </span>
              </button>
            ))}
          </div>
          <p className="border-t border-white/10 px-4 py-3 text-xs text-slate-300">{es ? 'Selecciona una fila para filtrar las estadísticas y el historial de partidos.' : 'Select a row to filter the record and match history.'}</p>
        </section>
        <section id="record-history" className={`${panel} lg:col-start-1 lg:row-start-1`}>
          <h2 className="border-b border-white/10 px-4 py-3 font-semibold">
            {es ? 'Historial de partidos' : 'Match history'} <span className="text-sm font-normal text-slate-300">· {selected ? selected + ' · ' : ''}{rows.length}</span>
          </h2>
          <ol className="divide-y divide-white/10">
            {rows.slice(0, limit).map(match => (
              <OpponentMatchRow locale={locale} key={match.id} match={match} result={match.result_outcome} stage={stageLabel(match)}
                opponent={match.opponent && profileForOpponent(match.opponent, match.type)?.name || match.opponent || (es ? 'Rival desconocido' : 'Unknown team')} />
            ))}
          </ol>
          {limit < rows.length && (
            <button type="button" onClick={() => setLimit(limit + STEP)}
              className="w-full cursor-pointer border-t border-white/10 py-4 text-sm font-semibold text-indigo-200 hover:bg-white/5">
              {es ? `Ver ${Math.min(STEP, rows.length - limit)} más · ${limit} de ${rows.length}` : `Show ${Math.min(STEP, rows.length - limit)} more · ${rows.length - limit} remaining`}
            </button>
          )}
        </section>
      </div>
    </>
  );
}
