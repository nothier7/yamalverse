import { ArrowUpRight, Gift, Timer } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import RatingBadge from '../../components/RatingBadge';
import TeamCrest from '../../components/TeamCrest';
import { formatMatchDate, getMatchOutcome, matchHref, readMatchScore } from '../../lib/matchSummary';
import { profileForOpponent, type OpponentMatch, type OpponentRecord } from '../../lib/opponents';
import { competitionLabel } from '../../lib/progression';

export function OpponentMatchRow({ match, opponent, stage, result }: {
  match: OpponentMatch; opponent: string; stage?: string; result?: string | null;
}) {
  const outcome = getMatchOutcome(result ?? null);
  const score = readMatchScore(match.result_score);
  const stats = [
    { label: 'Goals', value: match.goals, icon: <Image src="/goal.svg" width={13} height={13} alt="" className="invert opacity-80" /> },
    { label: 'Assists', value: match.assists, icon: <Gift aria-hidden="true" className="size-3.5" /> },
    { label: 'Minutes played', value: match.minutes, icon: <Timer aria-hidden="true" className="size-3.5" /> },
  ];

  return (
    <li className="relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-3 hover:bg-white/[0.04] sm:px-4">
      <div className="min-w-0">
        <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-xs text-slate-400">
          <time dateTime={match.date}>{formatMatchDate(match.date, 'full')}</time>
          {match.competition ? <span>{competitionLabel(match.competition)}</span> : null}
          {stage && <span>{stage}</span>}
        </div>
        <Link href={matchHref(match.id)} prefetch={false}
          className="mt-1 flex w-fit flex-wrap items-baseline gap-x-2 rounded-sm text-sm after:absolute after:inset-0 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300">
          {outcome && <span className={`rounded px-1.5 py-0.5 text-xs font-semibold ${outcome.className}`}>
            <span aria-hidden="true">{outcome.code}</span><span className="sr-only">{outcome.label}</span>
          </span>}
          {stage && <TeamCrest team={match.team} className="self-center" />}
          <span className="text-slate-200">{match.team ?? 'Unknown team'}</span>
          <span className="font-semibold tabular-nums text-white">
            {score ? `${score.teamScore}–${score.opponentScore}` : match.result_score ?? 'vs'}
          </span>
          {stage && <TeamCrest team={opponent} className="self-center" />}
          <span className="text-slate-200">{opponent}</span>
          <span className="sr-only">Match details on {formatMatchDate(match.date, 'full')}</span>
        </Link>
        <dl className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums text-slate-300">
          {stats.map(({ label, value, icon }) => (
            <div key={label} className="inline-flex items-center gap-1">
              <dt className="sr-only">{label}</dt>
              {icon}
              <dd>
                {value === null ? <><span aria-hidden="true">–</span><span className="sr-only">Not recorded</span></>
                  : <>{value}{label === 'Minutes played' ? <span aria-hidden="true">′</span> : null}</>}
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <RatingBadge rating={match.rating} />
    </li>
  );
}

export default function OpponentHistory({ record, id }: { record: OpponentRecord; id: string }) {
  const profile = profileForOpponent(record.name, record.type);
  const totals = [
    { label: 'Appearances', value: record.matches.length },
    { label: 'Goals', value: record.goals },
    { label: 'Assists', value: record.assists },
  ];

  return (
    <section id={id} aria-labelledby={`${id}-title`}>
      <div className="px-3 pb-3 pt-4 sm:px-4">
        <div className="flex items-center gap-3">
          <TeamCrest team={record.name} size={36} />
          <div className="min-w-0">
            <h2 id={`${id}-title`} className="text-lg font-semibold leading-tight text-white">{record.name}</h2>
            {record.type ? <p className="mt-0.5 text-xs text-slate-400">{record.type === 'Club' ? 'Club opponent' : 'National team'}</p> : null}
          </div>
          {profile && (
            <Link href={`/opponents/${profile.slug}`} aria-label={`Full record vs ${profile.name}`}
              className="ms-auto inline-flex min-h-10 shrink-0 items-center gap-1 rounded-sm text-xs font-medium text-indigo-200 hover:underline focus-visible:outline-2 focus-visible:outline-indigo-300">
              Full record <ArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
          )}
        </div>
        <dl className="mt-3 grid grid-cols-3 divide-x divide-white/10 border-y border-white/10 py-2 text-center">
          {totals.map(({ label, value }) => (
            <div key={label}>
              <dt className="text-xs text-slate-400">{label}</dt>
              <dd className="mt-0.5 text-lg font-semibold tabular-nums text-white">{value}</dd>
            </div>
          ))}
        </dl>
        {!record.complete ? <p className="mt-2 text-xs text-slate-400">Totals use recorded goals and assists only.</p> : null}
        <h3 className="mt-4 text-sm font-semibold text-white">Match history</h3>
      </div>
      <ol className="divide-y divide-white/10 border-t border-white/10">
        {record.matches.map((match) => <OpponentMatchRow key={match.id} match={match} opponent={record.name} />)}
      </ol>
    </section>
  );
}
