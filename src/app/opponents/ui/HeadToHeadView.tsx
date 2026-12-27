import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { competitionEs, dateEs, localeAlternates, teamEs, type Locale } from '../../lib/locale';
import Link from 'next/link';
import ShareBigGames from '../../big-games/ShareBigGames';
import { matchupCard } from '../../lib/bigGameCard';
import { shareUrl } from '../../lib/engagement';
import TeamCrest from '../../components/TeamCrest';
import Overview from '../../components/RecordOverview';
import RatingBadge from '../../components/RatingBadge';
import type { HeadToHead } from '../../lib/headToHead';
import { formatMatchDate, matchHref } from '../../lib/matchSummary';
import type { OpponentProfile } from '../../lib/opponents';
import { competitionLabel } from '../../lib/progression';
import { OpponentMatchRow } from './OpponentHistory';
import { ClasicoComparison, ClasicoMilestones } from './ClasicoRecord';
import ClasicoTimeline from './ClasicoTimeline';
import RivalryTimeline from './RivalryTimeline';

const panel = 'min-w-0 overflow-hidden rounded-xl border border-white/10 bg-slate-950/50';
const heading = 'border-b border-white/10 px-4 py-3 text-base font-semibold text-white';

function Breakdown({ periods, bySeason, locale }: { locale: Locale; periods: HeadToHead['periods']; bySeason: boolean }) {
  const es = locale === 'es';
  const label = es ? (bySeason ? 'Temporada' : 'Año') : (bySeason ? 'Season' : 'Year');
  const columns = es ? [label, 'PJ', 'Goles', 'Asist.', 'G+A'] : [label, 'Apps', 'Goals', 'Assists', 'G+A'];
  return (
    <section className={panel}>
      <h2 className={heading}>{es ? (bySeason ? 'Por temporada' : 'Por año natural') : (bySeason ? 'By season' : 'By calendar year')}</h2>
      <table className="w-full text-right text-sm tabular-nums">
        <caption className="sr-only">{es ? 'Partidos, goles y asistencias por ' : 'Appearances and goal contributions by '}{label.toLowerCase()}</caption>
        <thead className="bg-white/[0.035] text-xs text-slate-300">
          <tr>
            {columns.map((name) => (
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

function BestMatches({ matches, locale }: { matches: HeadToHead['best']; locale: Locale }) {
  const es = locale === 'es';
  return (
    <section className={panel}>
      <h2 className={heading}>{es ? 'Partidos con mejor valoración' : 'Highest-rated matches'}</h2>
      <ol className="divide-y divide-white/10">
        {matches.map((match) => (
          <li key={match.id}>
            <Link href={es ? '/es/partidos/' + match.id : matchHref(match.id)} prefetch={false}
              className="flex items-center gap-3 px-4 py-3 hover:bg-white/5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-300">
              <RatingBadge locale={locale} rating={match.rating} />
              <span className="min-w-0">
                <time dateTime={match.date} className="block text-sm font-medium text-white">{es ? dateEs(match.date, 'full') : formatMatchDate(match.date, 'full')}</time>
                {match.competition && <span className="block text-xs text-slate-300">{es ? competitionEs(match.competition) : competitionLabel(match.competition)}</span>}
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

export default function HeadToHeadView({ profile, report, summary, locale }: {
  locale: Locale;
  profile: OpponentProfile;
  report: HeadToHead;
  summary: string;
}) {
  const latest = report.matches[0];
  const es = locale === 'es';
  const name = es ? teamEs(profile.name) : profile.name;
  const clasico = profile.slug === 'real-madrid';
  const comparison = new URLSearchParams({ left: profile.slug });
  if (profile.type === 'International') comparison.set('team', 'international');
  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-5 text-white sm:px-6 sm:pt-8">
      <div className="flex items-center justify-between gap-3">
        <Link href={es ? '/es/rivales' : '/opponents'} className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-indigo-200 hover:underline focus-visible:outline-2 focus-visible:outline-indigo-300">
          <ArrowLeft aria-hidden="true" className="size-4" /> {es ? 'Todos los rivales' : 'All opponents'}
        </Link>
        {clasico ? <a href="#history-title" className="text-sm font-medium text-indigo-200 hover:underline">{es ? 'Historial' : 'Match history'} ↓</a>
          : <ShareBigGames locale={locale} card={matchupCard(profile, report, locale)} record={latest && {
            url: shareUrl(localeAlternates('/opponents/' + profile.slug, locale).canonical, new URLSearchParams()), through: latest.date,
          }} />}
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        <div>
          {clasico && <p className="mb-2 text-sm font-bold uppercase tracking-[0.16em] text-amber-200">El Clásico</p>}
          <h1 className="flex items-center gap-3 text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
            {!clasico && <TeamCrest team={profile.name} size={44} />}
            <span>{es ? 'Lamine Yamal vs. ' : 'Lamine Yamal vs '}{name}</span>
          </h1>
        </div>
        {clasico && (
          <div aria-hidden="true" className="flex shrink-0 items-center gap-2 sm:gap-5">
            <TeamCrest team="Barcelona" size={64} className="max-sm:size-10" />
            <span className="h-9 w-px rotate-12 bg-white/25 sm:h-14" />
            <TeamCrest team="Real Madrid" size={64} className="max-sm:size-10" />
          </div>
        )}
      </div>
      <p className="mt-2 max-w-2xl text-pretty text-sm leading-relaxed text-slate-300 sm:text-base">{summary}</p>
      {latest && (
        <Link href={es ? '/es/partidos/' + latest.id : matchHref(latest.id)} className="mt-3 inline-flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-indigo-200 hover:underline">
          <span>{es ? 'Último enfrentamiento' : 'Latest meeting'} · {es ? dateEs(latest.date, 'full') : formatMatchDate(latest.date, 'full')}</span>
          <span className="font-medium text-white">{es ? teamEs(latest.team) : latest.team} {latest.result_score ?? 'vs'} {name}</span>
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </Link>
      )}
      <div>
        <Link href={(es ? '/es/rivales/comparar?' : '/opponents/compare?') + comparison}
          className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-sky-200 hover:underline focus-visible:outline-2 focus-visible:outline-indigo-300">
          {es ? 'Comparar con otro rival' : 'Compare with another opponent'} →
        </Link>
      </div>
      <Overview locale={locale} {...report} />
      {!clasico && <RivalryTimeline report={report} slug={profile.slug} locale={locale} />}
      {clasico ? (
        <div className="grid min-w-0 items-start gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-x-12">
          <ClasicoComparison locale={locale} matches={report.matches} />
          <ClasicoMilestones locale={locale} report={report} />
          <ClasicoTimeline locale={locale} matches={report.matches} />
          {report.periods.length > 0 && <Breakdown locale={locale} periods={report.periods} bySeason />}
        </div>
      ) : (
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="grid min-w-0 gap-5 lg:col-start-2 lg:row-start-1">
          {report.periods.length > 0 && <Breakdown locale={locale} periods={report.periods} bySeason={profile.type === 'Club'} />}
          {report.best.length > 0 && <BestMatches locale={locale} matches={report.best} />}
        </div>
        <section className={`${panel} lg:col-start-1 lg:row-start-1`}>
          <h2 id="history-title" className={heading}>{es ? 'Historial de partidos' : 'Match history'}</h2>
          <ol aria-labelledby="history-title" className="divide-y divide-white/10">
            {report.matches.map((match) => <OpponentMatchRow locale={locale} key={match.id} match={match} opponent={profile.name} />)}
          </ol>
        </section>
      </div>
      )}
    </main>
  );
}
