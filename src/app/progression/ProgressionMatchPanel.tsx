import { ChevronLeft, ChevronRight, Timer } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { getTeamCrest, getTeamInitials } from '../components/teamCrests';
import { formatMatchDate, matchHref, readMatchScore } from '../lib/matchSummary';
import {
  competitionLabel, PROGRESSION_METRICS,
  type ProgressionMetric, type ProgressionPoint, type ProgressionView,
} from '../lib/progression';

function Crest({ team }: { team: string | null }) {
  const src = getTeamCrest(team);
  return src ? <Image src={src} alt="" width={18} height={18} className="size-[18px] object-contain"
    unoptimized={src.startsWith('https://')} /> : (
    <span aria-hidden="true" className="text-center text-[10px] font-semibold text-slate-400">{getTeamInitials(team)}</span>
  );
}

function formatRating(rating: ProgressionPoint['match']['rating']) {
  if (rating === null || (typeof rating === 'string' && !rating.trim())) return '–';
  const number = Number(rating);
  return Number.isFinite(number) ? String(Math.round(number * 10) / 10) : '–';
}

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
  const controls = 'grid size-9 shrink-0 place-items-center rounded-md border border-white/10 text-slate-200 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-indigo-300 disabled:opacity-35';

  return (
    <aside aria-labelledby="progression-match-title"
      className="min-w-0 border-t border-white/10 pt-4 md:border-t-0 md:border-l md:pt-0 md:pl-5">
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

      <div className="mt-4 rounded-xl border border-white/10 bg-slate-950/40 p-3">
        <div className="flex flex-wrap justify-between gap-x-2 gap-y-1 text-xs text-slate-400">
          <time dateTime={match.date}>{formatMatchDate(match.date, 'full')}</time>
          {match.competition && <span>{competitionLabel(match.competition)}</span>}
        </div>
        <div className="mt-3 grid gap-2">
          {sides.map(({ key, label, score }) => (
            <div key={key} className="grid grid-cols-[18px_minmax(0,1fr)_2ch] items-center gap-2 text-sm">
              <Crest team={label} />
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
            <dd className="font-semibold text-slate-200 tabular-nums">{formatRating(match.rating)}</dd>
          </div>
        </dl>
      </div>
      <Link href={matchHref(match.id)} prefetch={false}
        className="mt-3 inline-block rounded-sm text-xs font-medium text-indigo-200 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300">
        Full match stats <span aria-hidden="true">→</span>
      </Link>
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
