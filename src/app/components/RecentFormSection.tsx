import { Gift, Timer } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useRef } from 'react';
import { formatMatchDate, getMatchMetrics, readMatchScore } from '../lib/matchSummary';
import type { RecentMatchRow } from '../lib/queries/getRecentMatches';
import { getCompetitionLogo } from './competitionLogos';
import { getTeamCrest, getTeamInitials } from './teamCrests';
import styles from './RecentFormSection.module.css';

type FormProps = {
  matches: RecentMatchRow[];
  loading: boolean;
  error?: string | null;
};

const EXCEPTIONAL_RATING = 9;
const MATCH_OUTCOMES = {
  W: { label: 'Win', className: 'bg-emerald-300/10 text-emerald-200' },
  D: { label: 'Draw', className: 'bg-white/10 text-slate-200' },
  L: { label: 'Loss', className: 'bg-rose-300/10 text-rose-200' },
};
const MATCH_METRIC_ICONS = {
  goals: <Image src="/goal.svg" alt="" width={14} height={14} className="shrink-0 invert opacity-80" />,
  assists: <Gift aria-hidden="true" className="size-3.5 shrink-0" />,
  minutes: <Timer aria-hidden="true" className="size-3.5 shrink-0" />,
  yellow_cards: <span aria-hidden="true" className="h-2.5 w-1.5 shrink-0 rounded-[1px] bg-amber-300" />,
  red_cards: <span aria-hidden="true" className="h-2.5 w-1.5 shrink-0 rounded-[1px] bg-rose-400" />,
};

function getRatingClass(value: number | null) {
  if (value === null) return 'bg-[#828BA1] text-slate-950';
  if (value >= EXCEPTIONAL_RATING) return 'bg-[#374DF5] text-white';
  if (value >= 8) return 'bg-[#00ADC4] text-slate-950';
  if (value >= 7) return 'bg-[#00C424] text-slate-950';
  if (value >= 6.5) return 'bg-[#D9AF00] text-slate-950';
  if (value >= 6) return 'bg-[#ED7E07] text-slate-950';
  return 'bg-[#CD0B00] text-white';
}

function RatingBadge({ rating, featured = false }: Pick<RecentMatchRow, 'rating'> & { featured?: boolean }) {
  const numericRating = typeof rating === 'string' && rating.trim() ? Number(rating) : rating;
  const ratingValue = typeof numericRating === 'number' && Number.isFinite(numericRating)
    ? numericRating
    : null;
  const shouldShine = ratingValue !== null && ratingValue >= EXCEPTIONAL_RATING;
  const badge = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = badge.current;
    if (!shouldShine || !element || 'reflected' in element.dataset) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    if (typeof IntersectionObserver === 'undefined') {
      element.dataset.reflected = '';
      return;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry && entry.intersectionRatio >= 0.5) {
        element.dataset.reflected = '';
        observer.disconnect();
      }
    }, { threshold: 0.5 });

    observer.observe(element);
    return () => observer.disconnect();
  }, [shouldShine]);

  return (
    <div
      ref={badge}
      className={`grid shrink-0 place-items-center rounded-md font-semibold tabular-nums ${featured ? 'size-12 text-base' : 'size-9 text-sm'} ${getRatingClass(ratingValue)}${shouldShine ? ` ${styles.ratingShine}` : ''}`}
    >
      <span className="sr-only">Player rating: </span>
      <span className="relative z-10">
        {ratingValue === null ? '–' : Number.isInteger(ratingValue) ? ratingValue : ratingValue.toFixed(1)}
      </span>
    </div>
  );
}

function TeamCrest({ team, featured }: { team: string | null; featured: boolean }) {
  const crest = getTeamCrest(team);
  const size = featured ? 20 : 16;
  return crest ? (
    <Image src={crest} alt="" width={size} height={size}
      unoptimized={crest.startsWith('https://')} className="aspect-square object-contain" />
  ) : (
    <span aria-hidden="true" className="text-center text-[10px] font-semibold text-indigo-200/80">
      {getTeamInitials(team)}
    </span>
  );
}

function TeamsAndScore({ match, featured = false }: { match: RecentMatchRow; featured?: boolean }) {
  const score = readMatchScore(match.result_score);
  const teams = [
    { side: 'team', name: match.team, goals: score?.teamScore },
    { side: 'opponent', name: match.opponent, goals: score?.opponentScore },
  ];

  return (
    <div className="grid min-w-0 gap-1.5">
      {teams.map(({ side, name, goals }) => (
        <div key={side}
          className={`grid min-w-0 items-center gap-2 ${featured ? 'grid-cols-[20px_minmax(0,1fr)_2ch] text-base' : 'grid-cols-[16px_minmax(0,1fr)_2ch] text-sm'}`}>
          <TeamCrest team={name} featured={featured} />
          <span className={side === 'team' ? 'font-semibold text-white' : 'text-slate-300'}>
            {name?.trim() || 'Unknown team'}
          </span>
          <span className="text-right font-semibold tabular-nums text-white">{goals ?? '–'}</span>
        </div>
      ))}
    </div>
  );
}

function getOutcome(match: RecentMatchRow) {
  const outcome = match.result_outcome?.toUpperCase();
  return outcome === 'W' || outcome === 'D' || outcome === 'L'
    ? { code: outcome, ...MATCH_OUTCOMES[outcome] }
    : null;
}

function MatchEvents({ match, featured = false }: { match: RecentMatchRow; featured?: boolean }) {
  const metrics = getMatchMetrics(match, !featured);
  if (!metrics.length) return null;
  return (
    <span className={`inline-flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300 tabular-nums${featured ? '' : ' mt-1.5'}`}>
      {metrics.map(({ kind, count, label }) => (
        <span key={kind} title={label} className="inline-flex items-center gap-1 whitespace-nowrap">
          {MATCH_METRIC_ICONS[kind]}
          <span aria-hidden="true">{count}{kind === 'minutes' ? '′' : ''}</span>
          <span className="sr-only">{label}</span>
        </span>
      ))}
    </span>
  );
}

export function LatestMatch({ match, loading, error }: {
  match: RecentMatchRow | undefined;
  loading: boolean;
  error?: string | null;
}) {
  const outcome = match && getOutcome(match);

  return (
    <section aria-labelledby="latest-match-title" className="min-w-0 rounded-xl border border-white/10 bg-slate-950/55 px-4 py-3.5 sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h2 id="latest-match-title" className="text-xs font-semibold tracking-[0.12em] text-indigo-200 uppercase">
          Latest match
        </h2>
        {match && <time dateTime={match.date} className="text-xs text-slate-400">{formatMatchDate(match.date, 'full')}</time>}
      </div>
      {loading ? (
        <p role="status" className="mt-3 text-sm text-slate-400">Loading latest match…</p>
      ) : error || !match ? (
        <p className="mt-3 text-sm text-slate-400">{error || 'No recent match has been logged yet.'}</p>
      ) : (
        <>
          <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
            <TeamsAndScore match={match} featured />
            <RatingBadge rating={match.rating} featured />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/10 pt-2.5 text-xs text-slate-300">
            {outcome && <span className={`rounded px-1.5 py-0.5 font-semibold ${outcome.className}`}>{outcome.label}</span>}
            {match.competition && <span>{match.competition}</span>}
            <MatchEvents match={match} featured />
          </div>
        </>
      )}
    </section>
  );
}

function MatchRow({ match }: { match: RecentMatchRow }) {
  const outcome = getOutcome(match);
  const logo = getCompetitionLogo(match.competition);

  return (
    <li className={styles.matchCard}>
      <div className="grid grid-cols-[3rem_minmax(0,1fr)_2.25rem] items-center gap-3 px-2 py-2.5 sm:grid-cols-[3.5rem_minmax(0,1fr)_2.25rem] sm:gap-4 sm:px-3">
        <div className="grid justify-items-start gap-1 text-xs text-slate-400 tabular-nums">
          <time dateTime={match.date}>{formatMatchDate(match.date)}</time>
          <div className="flex items-center gap-1.5">
            {logo && <Image src={logo} alt="" width={18} height={18} unoptimized={logo.startsWith('https://')}
              className="size-[18px] object-contain" />}
            {match.competition && <span className="sr-only">{match.competition}</span>}
            {outcome && (
              <span className={`rounded px-1.5 py-0.5 text-[10px] leading-none font-semibold ${outcome.className}`}>
                <span aria-hidden="true">{outcome.code}</span>
                <span className="sr-only">{outcome.label}</span>
              </span>
            )}
          </div>
        </div>
        <div className="min-w-0">
          <TeamsAndScore match={match} />
          <MatchEvents match={match} />
        </div>
        <RatingBadge rating={match.rating} />
      </div>
    </li>
  );
}

export default function RecentFormSection({ matches, loading, error }: FormProps) {
  return (
    <section aria-labelledby="recent-form-title" className="min-w-0">
      <h2 id="recent-form-title" className="text-xl font-semibold tracking-tight text-white">Recent form</h2>
      {loading ? (
        <p role="status" className="mt-3 text-sm text-slate-400">Loading previous matches…</p>
      ) : error || !matches.length ? (
        <p className="mt-3 text-sm text-slate-400">{error ? 'Previous matches are unavailable.' : 'No earlier appearances to show.'}</p>
      ) : (
        <ul role="list" className="mt-3 divide-y divide-white/10 border-y border-white/10">
          {matches.map((match) => <MatchRow key={match.id} match={match} />)}
        </ul>
      )}
    </section>
  );
}
