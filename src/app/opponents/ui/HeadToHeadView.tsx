import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import ShareBigGames from '../../big-games/ShareBigGames';
import { matchupCard } from '../../lib/bigGameCard';
import TeamCrest from '../../components/TeamCrest';
import RatingBadge from '../../components/RatingBadge';
import type { HeadToHead } from '../../lib/headToHead';
import { formatMatchDate, matchHref } from '../../lib/matchSummary';
import type { OpponentProfile } from '../../lib/opponents';
import { competitionLabel } from '../../lib/progression';
import { OpponentMatchRow } from './OpponentHistory';

const panel = 'min-w-0 overflow-hidden rounded-xl border border-white/10 bg-slate-950/50';
const heading = 'border-b border-white/10 px-4 py-3 text-base font-semibold text-white';
const decimal = new Intl.NumberFormat('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function Overview({ totals, ratings, results }: HeadToHead) {
  const metrics = [
    ['Appearances', totals.appearances],
    ['Goals', totals.goals],
    ['Assists', totals.assists],
    ['Minutes', totals.minutes?.toLocaleString('en')],
    ['G+A per 90', totals.per90 === null ? null : decimal.format(totals.per90)],
    ['Avg. rating', ratings.average === null ? null : decimal.format(ratings.average)],
  ] as const;

  return (
    <section aria-label="Career record" className="my-6 tabular-nums">
      <dl className="grid grid-cols-3 gap-y-5 border-y border-white/15 py-5 text-center sm:grid-cols-6">
        {metrics.map(([label, value]) => (
          <div key={label} className="border-white/10 border-s first:border-s-0 max-sm:nth-4:border-s-0">
            <dt className="text-xs text-slate-300 sm:text-sm">{label}</dt>
            <dd className="mt-1 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              {value ?? <><span aria-hidden="true">–</span><span className="sr-only">Not recorded</span></>}
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
        <dl className="flex flex-wrap gap-x-5 gap-y-1">
          {Object.entries(results).map(([key, count]) => key === 'unknown' && !count ? null : (
            <div key={key} className="flex items-baseline gap-1.5">
              <dt className="text-slate-300 capitalize">{key}</dt>
              <dd className="font-semibold text-white">{count}</dd>
            </div>
          ))}
        </dl>
        <p className="text-xs text-slate-300">{ratings.count} of {totals.appearances} rated</p>
      </div>
    </section>
  );
}

function Breakdown({ periods, bySeason }: { periods: HeadToHead['periods']; bySeason: boolean }) {
  const label = bySeason ? 'Season' : 'Year';
  return (
    <section className={panel}>
      <h2 className={heading}>By {bySeason ? 'season' : 'calendar year'}</h2>
      <table className="w-full text-right text-sm tabular-nums">
        <caption className="sr-only">Appearances and goal contributions by {label.toLowerCase()}</caption>
        <thead className="bg-white/[0.035] text-xs text-slate-300">
          <tr>
            {[label, 'Apps', 'Goals', 'Assists', 'G+A'].map((name) => (
              <th scope="col" key={name} className="px-1 py-2 font-medium first:ps-4 first:text-left last:pe-4">{name}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-white/10">
          {periods.map(({ label, totals }) => (
            <tr key={label}>
              <th scope="row" className="py-3 ps-4 text-left font-medium text-white">{label}</th>
              <td className="px-1">{totals.appearances}</td>
              <td className="px-1">{totals.goals ?? '–'}</td>
              <td className="px-1">{totals.assists ?? '–'}</td>
              <td className="pe-4 font-semibold text-indigo-200">{totals.contributions ?? '–'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function BestMatches({ matches }: { matches: HeadToHead['best'] }) {
  return (
    <section className={panel}>
      <h2 className={heading}>Highest-rated matches</h2>
      <ol className="divide-y divide-white/10">
        {matches.map((match) => (
          <li key={match.id}>
            <Link href={matchHref(match.id)} prefetch={false}
              className="flex items-center gap-3 px-4 py-3 hover:bg-white/5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-300">
              <RatingBadge rating={match.rating} />
              <span className="min-w-0">
                <time dateTime={match.date} className="block text-sm font-medium text-white">{formatMatchDate(match.date, 'full')}</time>
                {match.competition && <span className="block text-xs text-slate-300">{competitionLabel(match.competition)}</span>}
              </span>
              <span className="ms-auto text-sm font-semibold tabular-nums">{match.result_score}</span>
              <ArrowUpRight aria-hidden="true" className="size-4 text-indigo-200" />
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function HeadToHeadView({ profile, report, summary }: {
  profile: OpponentProfile;
  report: HeadToHead;
  summary: string;
}) {
  const latest = report.matches[0];
  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-5 text-white sm:px-6 sm:pt-8">
      <div className="flex items-center justify-between gap-3">
        <Link href="/opponents" className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-indigo-200 hover:underline focus-visible:outline-2 focus-visible:outline-indigo-300">
          <ArrowLeft aria-hidden="true" className="size-4" /> All opponents
        </Link>
        <ShareBigGames card={matchupCard(profile, report)} />
      </div>
      <h1 className="mt-3 flex items-center gap-3 text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
        <TeamCrest team={profile.name} size={44} />
        <span>Lamine Yamal vs {profile.name}</span>
      </h1>
      <p className="mt-2 max-w-2xl text-pretty text-sm leading-relaxed text-slate-300 sm:text-base">{summary}</p>
      {latest && (
        <Link href={matchHref(latest.id)} className="mt-3 inline-flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-indigo-200 hover:underline">
          <span>Latest meeting · {formatMatchDate(latest.date, 'full')}</span>
          <span className="font-medium text-white">{latest.team} {latest.result_score ?? 'vs'} {profile.name}</span>
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </Link>
      )}
      <Overview {...report} />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="grid min-w-0 gap-5 lg:col-start-2 lg:row-start-1">
          {report.periods.length > 0 && <Breakdown periods={report.periods} bySeason={profile.type === 'Club'} />}
          {report.best.length > 0 && <BestMatches matches={report.best} />}
        </div>
        <section className={`${panel} lg:col-start-1 lg:row-start-1`}>
          <h2 id="history-title" className={heading}>Match history</h2>
          <ol aria-labelledby="history-title" className="divide-y divide-white/10">
            {report.matches.map((match) => <OpponentMatchRow key={match.id} match={match} opponent={profile.name} />)}
          </ol>
        </section>
      </div>
    </main>
  );
}
