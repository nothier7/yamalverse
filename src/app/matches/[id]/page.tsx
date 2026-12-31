import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import MatchBreakdown, { MatchTools } from '../../components/MatchBreakdown';
import RatingBadge from '../../components/RatingBadge';
import { TeamsAndScore } from '../../components/RecentFormSection';
import { positiveInteger, validMatchId } from '../../lib/matchArchive';
import { performanceLine, relatedRecords } from '../../lib/matchArchiveContext';
import { matchCompetition, matchStory } from '../../lib/matchStory';
import { formatMatchDate, getMatchOutcome, matchHref, readMatchScore } from '../../lib/matchSummary';
import { competitionLabel } from '../../lib/progression';
import { getPageMatch, type MatchDetail } from '../../lib/queries/getMatchDetail';
import { matchParams } from '../../lib/matchStatic';
import { matchSocialImage } from '../../lib/matchPreview';
import { localeAlternates } from '../../lib/locale';
import ShareMatch from '../ShareMatch';

type MatchPageProps = { params: Promise<{ id: string }> };

export const revalidate = 300;
export const dynamic = 'force-static';

export function generateStaticParams() {
  return matchParams();
}

function matchId(raw: string) {
  const id = positiveInteger(raw);
  return id !== null && validMatchId(id) ? id : null;
}

function matchTitle(match: MatchDetail) {
  return `${match.team ?? 'Unknown team'} vs ${match.opponent ?? 'unknown opponent'}`;
}

export async function generateMetadata({ params }: MatchPageProps): Promise<Metadata> {
  const id = matchId((await params).id);
  if (id === null) return { title: 'Match not found' };
  const result = await getPageMatch(id);
  if (result.kind !== 'match') return { title: 'Lamine Yamal Match Stats' };
  const { match } = result;
  const title = `Lamine Yamal: ${matchTitle(match)} · ${formatMatchDate(match.date, 'full')}`;
  const url = matchHref(id);
  const score = readMatchScore(match.result_score);
  const fixture = score && match.team && match.opponent
    ? `${match.team} ${score.teamScore}–${score.opponentScore} ${match.opponent}` : matchTitle(match);
  const competition = match.competition ? ', ' + matchCompetition(match, 'en') : '';
  const lead = matchStory(match, 'en')[0] ?? performanceLine(match) ?? 'See Lamine Yamal’s match stats.';
  const description = `${fixture}${competition}, ${formatMatchDate(match.date, 'full')}. ${lead}`;
  const images = [matchSocialImage(match, 'en')];
  return {
    title, description,
    alternates: localeAlternates(url, 'en'),
    openGraph: { title, description, url, images, locale: 'en_US', alternateLocale: 'es_ES', siteName: 'Yamalverse' },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}

export default async function MatchPage({ params }: MatchPageProps) {
  const id = matchId((await params).id);
  if (id === null) notFound();
  const result = await getPageMatch(id);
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
  const summary = matchStory(match, 'en').join(' ') || performanceLine(match);
  const records = relatedRecords(match);
  const headlineStats = [
    { label: 'Minutes', value: match.minutes },
    { label: 'Goals', value: match.goals },
    { label: 'Assists', value: match.assists },
    { label: 'Dribbles won', value: match.take_ons_successful },
  ];

  return (
    <main className="mx-auto w-full max-w-4xl px-4 pb-16 pt-5 sm:px-6 sm:pt-8">
      <div className="flex items-center justify-between gap-2">
        {back}
        <ShareMatch id={match.id} locale="en" />
      </div>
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
          {summary && <p className="mt-2 text-sm leading-relaxed text-slate-300 sm:text-base">{summary}</p>}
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
                {match.position && match.position !== '0' ? <span>{match.position}</span> : null}
                {match.motm ? <span className="text-amber-200">Player of the match</span> : null}
              </div>
            </div>
            <RatingBadge rating={match.rating} featured />
          </div>
          <dl className="mt-3 grid grid-cols-4 divide-x divide-white/10 border-t border-white/10 pt-3 text-center">
            {headlineStats.map(({ label, value }) => (
              <div key={label} className="px-1">
                <dt className="text-xs text-slate-400">{label}</dt>
                <dd className="mt-0.5 text-lg font-semibold tabular-nums text-white">
                  {value ?? <><span aria-hidden>–</span><span className="sr-only">Unavailable</span></>}
                </dd>
              </div>
            ))}
          </dl>
        </section>
        <MatchTools match={match} locale="en" />
      </header>

      {records.length > 0 && (
        <nav aria-label="Related records" className="mt-3 flex flex-wrap gap-x-5 text-sm font-medium text-indigo-200">
          {records.map(({ href, label }) => (
            <Link key={href} href={href} prefetch={false} className="py-2 hover:underline">{label} →</Link>
          ))}
        </nav>
      )}

      <MatchBreakdown match={match} locale="en" />
    </main>
  );
}
