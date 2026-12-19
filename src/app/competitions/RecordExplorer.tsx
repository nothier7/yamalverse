'use client';

import { useState } from 'react';
import Link from 'next/link';
import ShareBigGames from '../big-games/ShareBigGames';
import RecordOverview from '../components/RecordOverview';
import TeamCrest from '../components/TeamCrest';
import type { BigGameCard } from '../lib/bigGameCard';
import { recordSplits, recordSummary, splitRecords, stageLabel, type RecordMatch, type RecordPage } from '../lib/competitionRecords';
import { formatMatchDate, getMatchOutcome, matchHref } from '../lib/matchSummary';
import { profileForOpponent } from '../lib/opponents';
import { OpponentMatchRow } from '../opponents/ui/OpponentHistory';

const finalMonth = new Intl.DateTimeFormat('en-GB', { month: 'short', year: '2-digit', timeZone: 'UTC' });

function FinalsRun({ matches }: { matches: RecordMatch[] }) {
  return (
    <section aria-label="Finals, oldest first" className="my-5 flex flex-wrap gap-x-1 gap-y-3 border-y border-white/10 py-2">
      {matches.slice().reverse().map(match => {
        const result = getMatchOutcome(match.result_outcome);
        const label = `${formatMatchDate(match.date, 'full')} · ${match.team} ${match.result_score ?? 'vs'} ${match.opponent} · ${result?.label ?? 'Result unknown'}`;
        return (
          <Link key={match.id} href={matchHref(match.id)} prefetch={false} title={label} aria-label={label}
            className="grid min-w-10 flex-1 justify-items-center gap-2 rounded-lg py-2 hover:bg-white/10">
            <time dateTime={match.date} className="text-[11px] tabular-nums text-slate-300 sm:text-xs">{finalMonth.format(new Date(match.date))}</time>
            <TeamCrest team={match.opponent} size={26} />
            <span className={`rounded px-2 py-1 text-xs font-semibold ${result?.className ?? ''}`}>{result?.code ?? '–'}</span>
          </Link>
        );
      })}
    </section>
  );
}

const STEP = 12;
const panel = 'min-w-0 overflow-hidden rounded-xl border border-white/10 bg-[#0d1332]';

export default function RecordExplorer({ page, matches }: { page: RecordPage; matches: RecordMatch[] }) {
  const splits = recordSplits(page);
  const [split, setSplit] = useState(splits[0]);
  const [selection, setSelection] = useState<string | null>(null);
  const [limit, setLimit] = useState(STEP);
  const groups = splitRecords(matches, split);
  const active = groups.find(group => group.label === selection);
  const rows = active?.rows ?? matches;
  const { totals, ratings, results } = recordSummary(rows);
  const peak = Math.max(1, ...groups.map(group => group.contributions ?? 0));
  const card: BigGameCard = {
    kind: page.slug === 'finals' ? 'Finals' : page.slug === 'knockouts' ? 'Knockouts' : 'Competition',
    context: 'key' in page ? page.type === 'Club' ? 'Barcelona' : 'Spain'
      : active && split === 'Competition' ? active.label : 'All competitions',
    criteria: active ? `${split} · ${active.label}` : 'Career',
    opponent: 'key' in page ? page.name : null, crest: null,
    ...totals, average: ratings.average, rated: ratings.count,
  };

  function select(label: string | null) {
    setSelection(label);
    setLimit(STEP);
  }

  return (
    <>
      {page.slug === 'finals' && <FinalsRun matches={matches} />}
      <div className="mt-6 flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold" aria-live="polite">
          {active?.label ?? 'Career record'}
          {active && <button type="button" onClick={() => select(null)} className="ms-3 cursor-pointer py-2 text-sm font-medium text-indigo-200 hover:underline">Reset ×</button>}
        </h2>
        <ShareBigGames card={card} />
      </div>
      <RecordOverview totals={totals} results={results} ratings={ratings} />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className={`${panel} lg:col-start-2 lg:row-start-1`}>
          <div className="flex items-center gap-4 border-b border-white/10 px-4 text-sm">
            {splits.map(option => (
              <button type="button" key={option} onClick={() => { setSplit(option); select(null); }}
                aria-pressed={split === option} className="cursor-pointer border-b-2 border-transparent py-3 font-medium text-slate-300 hover:text-white aria-pressed:border-indigo-300 aria-pressed:text-white">
                {option}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-4 px-4 py-3 text-xs text-slate-300">
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-sm bg-sky-300" />Goals</span>
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-sm bg-rose-300" />Assists</span>
            <span className="ms-auto">G+A</span>
          </div>
          <div className="divide-y divide-white/10">
            {groups.map(group => (
              <button type="button" key={group.label} aria-pressed={group === active}
                onClick={() => select(group === active ? null : group.label)} aria-controls="record-history"
                className="block w-full cursor-pointer px-4 py-3 text-left text-sm hover:bg-white/5 focus-visible:outline-offset-[-2px] aria-pressed:bg-indigo-300/15">
                <span className="flex items-center gap-2">
                  {split === 'Team' && <TeamCrest team={group.label} size={18} />}
                  <span className="font-semibold">{group.label}</span>
                  <span className="text-xs text-slate-300">{group.appearances} {group.appearances === 1 ? 'game' : 'games'}</span>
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
          <p className="border-t border-white/10 px-4 py-3 text-xs text-slate-300">Select a row to filter the record and match history.</p>
        </section>
        <section id="record-history" className={`${panel} lg:col-start-1 lg:row-start-1`}>
          <h2 className="border-b border-white/10 px-4 py-3 font-semibold">
            Match history <span className="text-sm font-normal text-slate-300">· {active ? active.label + ' · ' : ''}{rows.length}</span>
          </h2>
          <ol className="divide-y divide-white/10">
            {rows.slice(0, limit).map(match => (
              <OpponentMatchRow key={match.id} match={match} result={match.result_outcome} stage={stageLabel(match)}
                opponent={match.opponent && profileForOpponent(match.opponent, match.type)?.name || match.opponent || 'Unknown team'} />
            ))}
          </ol>
          {limit < rows.length && (
            <button type="button" onClick={() => setLimit(limit + STEP)}
              className="w-full cursor-pointer border-t border-white/10 py-4 text-sm font-semibold text-indigo-200 hover:bg-white/5">
              Show {Math.min(STEP, rows.length - limit)} more · {rows.length - limit} remaining
            </button>
          )}
        </section>
      </div>
    </>
  );
}
