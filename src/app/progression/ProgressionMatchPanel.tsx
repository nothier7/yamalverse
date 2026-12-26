import { ChevronLeft, ChevronRight, Timer } from 'lucide-react';
import Link from 'next/link';
import RatingBadge from '../components/RatingBadge';
import TeamCrest from '../components/TeamCrest';
import { formatMatchDate, matchHref, readMatchScore } from '../lib/matchSummary';
import {
  competitionLabel, PROGRESSION_METRICS,
  type ProgressionMetric, type ProgressionPoint, type ProgressionView,
} from '../lib/progression';

export default function ProgressionMatchPanel({
  point, index, count, metric, view, onSelect,
}: {
  point: ProgressionPoint;
  index: number;
  count: number;
  metric: ProgressionMetric;
  view: ProgressionView;
  onSelect: (index: number) => void;
}) {
  const { match, value, total } = point;
  const scores = readMatchScore(match.result_score);
  const sides = [
    { key: 'team', label: match.team, score: scores?.teamScore },
    { key: 'opponent', label: match.opponent, score: scores?.opponentScore },
  ];
  const stats = [
    { label: 'Goals', value: match.goals },
    { label: 'Assists', value: match.assists },
    { label: 'Dribbles', value: match.take_ons_successful },
  ];
  const controls = 'grid size-10 shrink-0 place-items-center rounded-md border border-white/10 text-slate-200 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-indigo-300 disabled:opacity-35';

  return (
    <aside aria-labelledby="progression-match-title"
      className="min-w-0 border-t border-white/10 p-4 sm:p-5 md:border-t-0 md:border-l">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 id="progression-match-title" className="text-sm font-semibold text-white">Selected match</h2>
          <p className="mt-0.5 text-xs tabular-nums text-slate-400">{index + 1} of {count}</p>
        </div>
        <div className="flex gap-1.5">
          <button type="button" aria-label="Previous match" className={controls} disabled={index === 0}
            onClick={() => onSelect(index - 1)}><ChevronLeft aria-hidden="true" className="size-4" /></button>
          <button type="button" aria-label="Next match" className={controls} disabled={index === count - 1}
            onClick={() => onSelect(index + 1)}><ChevronRight aria-hidden="true" className="size-4" /></button>
        </div>
      </div>

      <div className="mt-5 border-y border-white/10 py-4">
        <div className="flex flex-wrap justify-between gap-x-2 gap-y-1 text-xs text-slate-400">
          <time dateTime={match.date}>{formatMatchDate(match.date, 'full')}</time>
          {match.competition && <span>{competitionLabel(match.competition)}</span>}
        </div>
        <div className="mt-3 grid gap-2">
          {sides.map(({ key, label, score }) => (
            <div key={key} className="grid grid-cols-[22px_minmax(0,1fr)_2ch] items-center gap-2 text-sm">
              <TeamCrest team={label} size={22} />
              <span className={key === 'team' ? 'font-semibold text-white' : 'text-slate-300'}>{label ?? 'Unknown team'}</span>
              <span className="text-right font-semibold tabular-nums text-white">{score ?? '–'}</span>
            </div>
          ))}
        </div>
        <dl className="mt-3 grid grid-cols-3 divide-x divide-white/10 border-t border-white/10 pt-3 text-center">
          {stats.map(({ label, value }) => (
            <div key={label}>
              <dt className="text-xs text-slate-400">{label}</dt>
              <dd className="font-semibold text-white tabular-nums">{value ?? '–'}</dd>
            </div>
          ))}
        </dl>
        <dl className="mt-3 flex items-center justify-between gap-3 border-t border-white/10 pt-3 text-xs">
          <div className="flex items-center gap-1.5 text-slate-400">
            <Timer aria-hidden="true" className="size-3.5" />
            <dt>Minutes</dt>
            <dd className="font-semibold text-slate-200 tabular-nums">{match.minutes ?? '–'}</dd>
          </div>
          <div className="flex items-center gap-1.5 text-slate-400">
            <dt>Rating</dt>
            <dd><RatingBadge key={match.id} rating={match.rating} /></dd>
          </div>
        </dl>
      </div>
      <Link href={matchHref(match.id)} prefetch={false}
        className="mt-3 inline-block rounded-sm text-xs font-medium text-indigo-200 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300">
        Full match stats <span aria-hidden="true">→</span>
      </Link>
      {view === 'form' && point.average !== null && (
        <p className="mt-3 text-xs text-slate-300">Five-match average through this game:
          <span className="ml-1 font-semibold text-amber-200">{point.average} {PROGRESSION_METRICS[metric].short}</span>
        </p>
      )}
      {view === 'career' && (
        <p className="mt-3 text-xs text-slate-400">
          Running total after this match: <span className="font-semibold text-indigo-200">{total ?? '–'} {metric === 'ga' ? 'G+A' : PROGRESSION_METRICS[metric].short.toLowerCase()}</span>
        </p>
      )}
      <span className="sr-only" aria-live="polite">
        {formatMatchDate(match.date, 'full')}, {match.team} versus {match.opponent}. {PROGRESSION_METRICS[metric].label}: {value ?? 'not recorded'}.
      </span>
    </aside>
  );
}
