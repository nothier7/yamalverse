'use client';

import { useState } from 'react';
import ShareBigGames from '../../big-games/ShareBigGames';
import { clasicoCard } from '../../lib/bigGameCard';
import { CLASICO_FILTERS, clasicoMatches, type ClasicoFilter } from '../../lib/clasico';
import { recordSummary, stageLabel, type RecordMatch } from '../../lib/competitionRecords';
import { OpponentMatchRow } from './OpponentHistory';

export default function ClasicoTimeline({ matches }: { matches: RecordMatch[] }) {
  const [filter, setFilter] = useState<ClasicoFilter>('All');
  const rows = clasicoMatches(matches, filter);
  const summary = recordSummary(rows);

  return (
    <section className="min-w-0 overflow-hidden rounded-xl border border-white/10 bg-slate-950/50">
      <div className="border-b border-white/10 px-3 py-3 sm:px-4">
        <div className="flex items-center justify-between gap-2">
          <h2 id="history-title" className="scroll-mt-24 text-lg font-semibold">Match history</h2>
          {rows.length > 0 && <ShareBigGames card={clasicoCard(filter, summary)} />}
        </div>
        <div role="group" aria-label="Filter El Clásico matches" className="mt-3 flex rounded-lg bg-white/5 p-1">
          {CLASICO_FILTERS.map(label => (
            <button type="button" key={label} onClick={() => setFilter(label)} aria-pressed={filter === label}
              className="flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md text-sm font-semibold text-slate-300 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-indigo-300 aria-pressed:bg-[#303a66] aria-pressed:text-white motion-reduce:transition-none">
              {label} <span className="text-xs font-normal tabular-nums">{clasicoMatches(matches, label).length}</span>
            </button>
          ))}
        </div>
        <p role="status" className="mt-3 text-xs text-slate-300">
          {rows.length === 0 ? 'No appearances in this category.' : <>
            {filter === 'All' ? 'All competitions' : filter} · {summary.totals.goals ?? '–'} {summary.totals.goals === 1 ? 'goal' : 'goals'}
            {' · '}{summary.totals.assists ?? '–'} {summary.totals.assists === 1 ? 'assist' : 'assists'} · {summary.totals.minutes ?? '–'} min
          </>}
        </p>
      </div>
      <ol aria-labelledby="history-title" className="divide-y divide-white/10">
        {rows.map(match => <OpponentMatchRow key={match.id} match={match} opponent="Real Madrid"
          stage={stageLabel(match)} result={match.result_outcome} />)}
      </ol>
    </section>
  );
}
