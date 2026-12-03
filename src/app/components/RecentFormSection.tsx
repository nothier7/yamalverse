import { Gift, Timer } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { formatMatchDate, getMatchMetrics, getMatchOutcome, matchHref, readMatchScore } from '../lib/matchSummary';
import { competitionLabel } from '../lib/progression';
import type { RecentMatchRow } from '../lib/queries/getRecentMatches';
import { getCompetitionLogo } from './competitionLogos';
import RatingBadge from './RatingBadge';
import { getTeamCrest, getTeamInitials } from './teamCrests';
import styles from './RecentFormSection.module.css';

type FormProps = {
  matches: RecentMatchRow[];
  loading: boolean;
  error?: string | null;
};

const MATCH_METRIC_ICONS = {
  goals: <Image src="/goal.svg" alt="" width={14} height={14} className="shrink-0 invert opacity-80" />,
  assists: <Gift aria-hidden="true" className="size-3.5 shrink-0" />,
  minutes: <Timer aria-hidden="true" className="size-3.5 shrink-0" />,
  yellow_cards: <span aria-hidden="true" className="h-2.5 w-1.5 shrink-0 rounded-[1px] bg-amber-300" />,
  red_cards: <span aria-hidden="true" className="h-2.5 w-1.5 shrink-0 rounded-[1px] bg-rose-400" />,
};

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

export function TeamsAndScore({ match, featured = false }: { match: RecentMatchRow; featured?: boolean }) {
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
  const outcome = match && getMatchOutcome(match.result_outcome);

  return (
    <section aria-labelledby="latest-match-title" className="min-w-0 rounded-xl border border-white/10 bg-slate-950/55 px-4 py-3.5 sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h2 id="latest-match-title" className="text-xs font-semibold tracking-[0.12em] text-indigo-200 uppercase">
          Latest match
        </h2>
        <Link href="/matches" className="rounded-sm py-1 text-xs font-medium text-indigo-200 hover:underline focus-visible:outline-2 focus-visible:outline-indigo-300">
          All matches <span aria-hidden="true">→</span>
        </Link>
      </div>
      {loading ? (
        <p role="status" className="mt-3 text-sm text-slate-400">Loading latest match…</p>
      ) : error || !match ? (
        <p className="mt-3 text-sm text-slate-400">{error || 'No recent match has been logged yet.'}</p>
      ) : (
        <Link href={matchHref(match.id)} prefetch={false}
          className="block rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-300">
          <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
            <TeamsAndScore match={match} featured />
            <RatingBadge rating={match.rating} featured />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/10 pt-2.5 text-xs text-slate-300">
            {outcome && <span className={`rounded px-1.5 py-0.5 font-semibold ${outcome.className}`}>{outcome.label}</span>}
            {match.competition && <span>{competitionLabel(match.competition)}</span>}
            <time dateTime={match.date} className="text-slate-400">{formatMatchDate(match.date)}</time>
            <MatchEvents match={match} featured />
            <span className="sr-only">Match details</span>
          </div>
        </Link>
      )}
    </section>
  );
}

export function MatchRow({ match, archive = false }: { match: RecentMatchRow; archive?: boolean }) {
  const outcome = getMatchOutcome(match.result_outcome);
  const logo = getCompetitionLogo(match.competition);

  return (
    <li className={styles.matchCard}>
      <Link href={matchHref(match.id)} prefetch={false}
        className={`grid items-center gap-3 px-2 py-2.5 hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-indigo-300 sm:gap-4 sm:px-3 ${archive ? 'grid-cols-[4.5rem_minmax(0,1fr)_2.25rem] sm:grid-cols-[7rem_minmax(0,1fr)_2.25rem]' : 'grid-cols-[3rem_minmax(0,1fr)_2.25rem] sm:grid-cols-[3.5rem_minmax(0,1fr)_2.25rem]'}`}>
        <div className="grid justify-items-start gap-1 text-xs text-slate-400 tabular-nums">
          <time dateTime={match.date}>{formatMatchDate(match.date)}</time>
          {archive && match.competition ? <span className="text-xs leading-tight text-slate-300">{competitionLabel(match.competition)}</span> : null}
          <div className="flex items-center gap-1.5">
            {logo && <Image src={logo} alt="" width={18} height={18} unoptimized={logo.startsWith('https://')}
              className="size-[18px] object-contain" />}
            {!archive && match.competition ? <span className="sr-only">{competitionLabel(match.competition)}</span> : null}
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
        <span className="sr-only">Match details</span>
      </Link>
    </li>
  );
}

export default function RecentFormSection({ matches, loading, error }: FormProps) {
  return (
    <section aria-labelledby="recent-form-title" className="min-w-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="recent-form-title" className="text-xl font-semibold tracking-tight text-white">Recent form</h2>
        <div className="flex gap-4 text-xs font-medium text-indigo-200 sm:text-sm">
          <Link href="/progression" className="rounded-sm py-1 hover:underline focus-visible:outline-2 focus-visible:outline-indigo-300">Progression</Link>
          <Link href="/opponents" className="rounded-sm py-1 hover:underline focus-visible:outline-2 focus-visible:outline-indigo-300">Opponents</Link>
        </div>
      </div>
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
