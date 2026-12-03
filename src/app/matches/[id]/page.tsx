import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactElement } from 'react';
import RatingBadge from '../../components/RatingBadge';
import { TeamsAndScore } from '../../components/RecentFormSection';
import { positiveInteger } from '../../lib/matchArchive';
import { formatMatchDate, getMatchOutcome, matchHref } from '../../lib/matchSummary';
import { competitionLabel } from '../../lib/progression';
import { getMatchDetail, type MatchDetail } from '../../lib/queries/getMatchDetail';

type MatchPageProps = { params: Promise<{ id: string }> };
type Stat = { label: string; value: number | string | ReactElement | null };
const NUMBER = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });

function matchId(raw: string) {
  const id = positiveInteger(raw);
  return id !== null && id <= 2_147_483_647 ? id : null;
}

function matchTitle(match: MatchDetail) {
  return `${match.team ?? 'Unknown team'} vs ${match.opponent ?? 'unknown opponent'}`;
}

export async function generateMetadata({ params }: MatchPageProps): Promise<Metadata> {
  const id = matchId((await params).id);
  if (id === null) return { title: 'Match not found' };
  const result = await getMatchDetail(id);
  if (result.kind !== 'match') return { title: 'Lamine Yamal Match Stats' };
  const { match } = result;
  return {
    title: `${matchTitle(match)} · ${formatMatchDate(match.date, 'full')}`,
    description: `Lamine Yamal’s match statistics for ${matchTitle(match)} on ${formatMatchDate(match.date, 'full')}.`,
    alternates: { canonical: matchHref(id) },
  };
}

function statValue(value: Stat['value']) {
  if (value === null) return <><span aria-hidden="true">–</span><span className="sr-only">Not recorded</span></>;
  return typeof value === 'number' ? NUMBER.format(value) : value;
}

function completedOf(completed: number | null, attempted: number | null) {
  return completed === null && attempted === null ? null
    : <>{statValue(completed)} <span aria-hidden="true">/</span><span className="sr-only"> of </span> {statValue(attempted)}</>;
}

function StatGroup({ title, rows }: { title: string; rows: Stat[] }) {
  return (
    <section className="min-w-0 overflow-hidden rounded-xl border border-white/10 bg-slate-950/50">
      <h2 className="border-b border-white/10 bg-white/[0.035] px-4 py-3 text-sm font-semibold text-white">{title}</h2>
      <dl className="divide-y divide-white/10">
        {rows.map(({ label, value }) => (
          <div key={label} className="flex items-baseline justify-between gap-3 px-4 py-2.5 text-sm">
            <dt className="text-slate-300">{label}</dt>
            <dd className="shrink-0 font-semibold tabular-nums text-white">{statValue(value)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default async function MatchPage({ params }: MatchPageProps) {
  const id = matchId((await params).id);
  if (id === null) notFound();
  const result = await getMatchDetail(id);
  if (result.kind === 'missing') notFound();
  const back = (
    <Link href="/matches" className="inline-flex min-h-10 items-center gap-2 rounded-md text-sm font-medium text-indigo-200 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300">
      <ArrowLeft aria-hidden="true" className="size-4" /> All matches
    </Link>
  );
  if (result.kind === 'unavailable') {
    return (
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        {back}
        <h1 className="mt-3 text-2xl font-semibold text-white">Match details</h1>
        <p role="alert" className="mt-2 text-sm text-slate-300">The match details couldn’t be loaded. Try refreshing the page.</p>
      </main>
    );
  }

  const { match } = result;
  const outcome = getMatchOutcome(match.result_outcome);
  const headlineStats = [
    { label: 'Minutes', value: match.minutes },
    { label: 'Goals', value: match.goals },
    { label: 'Assists', value: match.assists },
    { label: 'Dribbles won', value: match.take_ons_successful },
  ];
  const passAccuracy = match.pass_completion_pct === null ? null : `${NUMBER.format(match.pass_completion_pct)}%`;
  const dribbleLine = completedOf(match.take_ons_successful, match.take_ons_attempted);
  const passes = completedOf(match.passes_completed, match.passes_attempted);

  return (
    <main className="mx-auto w-full max-w-4xl px-4 pb-16 pt-5 sm:px-6 sm:pt-8">
      {back}
      <header className="mt-3 overflow-hidden rounded-xl border border-white/10 bg-[#111635]">
        <div className="px-4 py-4 sm:px-6 sm:py-5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-300 sm:text-sm">
            <time dateTime={match.date}>{formatMatchDate(match.date, 'full')}</time>
            {match.competition ? <span>· {competitionLabel(match.competition)}</span> : null}
            {match.round ? <span>· {match.round}</span> : null}
            {match.location ? <span>· {match.location}</span> : null}
            {outcome ? <span className={`rounded px-1.5 py-0.5 text-xs font-semibold ${outcome.className}`}>{outcome.label}</span> : null}
          </div>
          <h1 className="mt-2.5 text-2xl font-semibold tracking-tight text-white sm:text-3xl">{matchTitle(match)}</h1>
          <div className="mt-4 max-w-sm rounded-lg border border-white/10 bg-slate-950/50 px-3 py-2.5">
            <TeamsAndScore match={match} featured />
          </div>
        </div>
        <section aria-labelledby="match-performance" className="border-t border-white/10 bg-slate-950/45 px-4 py-4 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 id="match-performance" className="font-semibold text-white">Lamine Yamal</h2>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-300">
                {match.start !== null ? <span>{match.start ? 'Starter' : 'Substitute'}</span> : null}
                {match.position ? <span>{match.position}</span> : null}
                {match.motm ? <span className="text-amber-200">Player of the match</span> : null}
              </div>
            </div>
            <RatingBadge rating={match.rating} featured />
          </div>
          <dl className="mt-3 grid grid-cols-4 divide-x divide-white/10 border-t border-white/10 pt-3 text-center">
            {headlineStats.map(({ label, value }) => (
              <div key={label} className="px-1">
                <dt className="text-xs text-slate-400">{label}</dt>
                <dd className="mt-0.5 text-lg font-semibold tabular-nums text-white">{statValue(value)}</dd>
              </div>
            ))}
          </dl>
        </section>
      </header>

      <div className="mt-4 grid items-start gap-4 sm:grid-cols-2">
        <StatGroup title="Shooting" rows={[
          { label: 'Shots', value: match.shots_total },
          { label: 'Shots on target', value: match.shots_on_target },
          { label: 'Expected goals (xG)', value: match.xg },
          { label: 'Non-penalty xG', value: match.npxg },
          { label: 'Penalty goals', value: match.penalty_goals },
          { label: 'Penalty attempts', value: match.penalty_attempts },
        ]} />
        <StatGroup title="On the ball" rows={[
          { label: 'Touches', value: match.touches },
          { label: 'Passes completed / attempted', value: passes },
          { label: 'Pass accuracy', value: passAccuracy },
          { label: 'Expected assists (xA)', value: match.xa },
          { label: 'Dribbles won / attempted', value: dribbleLine },
          { label: 'Progressive passes', value: match.progressive_passes },
          { label: 'Progressive carries', value: match.progressive_carries },
        ]} />
        <StatGroup title="Defending and discipline" rows={[
          { label: 'Tackles', value: match.tackles },
          { label: 'Interceptions', value: match.interceptions },
          { label: 'Blocks', value: match.blocks },
          { label: 'Yellow cards', value: match.yellow_cards },
          { label: 'Red cards', value: match.red_cards },
        ]} />
      </div>
      <p className="mt-4 text-xs text-slate-400">A dash means the stat wasn’t recorded for this match.</p>
    </main>
  );
}
