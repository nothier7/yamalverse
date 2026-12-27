import Image from 'next/image';
import ShareMatch from '../matches/ShareMatch';
import Link from 'next/link';
import { competitionName, teamName } from '../lib/footballNames';
import { readMatchScore } from '../lib/matchSummary';
import { localizedPath, type SiteLanguage } from '../lib/siteLanguages';
import { cardText, gameDate, gameHref, gameOutcome } from '../localizedGames/matchText';
import type { RecentMatchRow } from '../lib/queries/getRecentMatches';
import { getCompetitionLogo } from './competitionLogos';
import MatchEvents from './MatchEvents';
import RatingBadge from './RatingBadge';
import TeamCrest from './TeamCrest';
import styles from './RecentFormSection.module.css';

type FormProps = {
  matches: RecentMatchRow[];
  loading: boolean;
  error?: string | null;
};

export function TeamsAndScore({ match, featured = false, locale = 'en' }: {
  match: Pick<RecentMatchRow, 'team' | 'opponent' | 'result_score'>;
  featured?: boolean;
  locale?: SiteLanguage;
}) {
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
          <TeamCrest team={name} size={featured ? 20 : 16} />
          <span className={side === 'team' ? 'font-semibold text-white' : 'text-slate-300'}>
            {locale === 'en' ? name?.trim() || 'Unknown team' : teamName(name, locale)}
          </span>
          <span className="text-right font-semibold tabular-nums text-white">{goals ?? '–'}</span>
        </div>
      ))}
    </div>
  );
}

export function LatestMatch({ match, loading, error, locale = 'en' }: {
  locale?: SiteLanguage;
  match: RecentMatchRow | undefined;
  loading: boolean;
  error?: string | null;
}) {
  const outcome = match && gameOutcome(match.result_outcome, locale);
  const text = cardText[locale];

  return (
    <section aria-labelledby="latest-match-title" className="min-w-0 rounded-xl border border-white/10 bg-slate-950/55 px-4 py-3.5 sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h2 id="latest-match-title" className="text-xs font-semibold tracking-[0.12em] text-indigo-200 uppercase">
          {text.latest}
        </h2>
        <Link href={localizedPath('/matches', locale) ?? '/matches'} className="rounded-sm py-1 text-xs font-medium text-indigo-200 hover:underline focus-visible:outline-2 focus-visible:outline-indigo-300">
          {text.all} <span aria-hidden="true">→</span>
        </Link>
      </div>
      {loading ? (
        <p role="status" className="mt-3 text-sm text-slate-400">{text.loading}</p>
      ) : error || !match ? (
        <p className="mt-3 text-sm text-slate-400">{error || text.empty}</p>
      ) : (
        <Link href={gameHref(match.id, locale)} prefetch={false}
          className="block rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-300">
          <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
            <TeamsAndScore match={match} locale={locale} featured />
            <RatingBadge rating={match.rating} locale={locale} featured />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/10 pt-2.5 text-xs text-slate-300">
            {outcome && <span className={`rounded px-1.5 py-0.5 font-semibold ${outcome.className}`}>{outcome.label}</span>}
            {match.competition && <span>{competitionName(match.competition, locale)}</span>}
            <time dateTime={match.date} className="text-slate-400">{gameDate(match.date, locale)}</time>
            <MatchEvents match={match} showCards={false} locale={locale} />
            <span className="sr-only">{text.details}</span>
          </div>
        </Link>
      )}
      {!loading && !error && match && <div className="mt-3 flex items-center justify-between gap-2">
        <ShareMatch key={match.id} id={match.id} locale={locale} />
        <Link href={gameHref(match.id, locale)} prefetch={false} className="py-2 text-xs text-indigo-200 hover:underline">
          {text.details} →
        </Link>
      </div>}
    </section>
  );
}

export function MatchRow({ match, archive = false, locale = 'en', stage }: {
  match: Omit<RecentMatchRow, 'location' | 'yellow_cards' | 'red_cards'> & Partial<Pick<RecentMatchRow, 'yellow_cards' | 'red_cards'>>;
  archive?: boolean;
  locale?: SiteLanguage;
  stage?: string;
}) {
  const outcome = gameOutcome(match.result_outcome, locale);
  const competition = match.competition && competitionName(match.competition, locale);
  const logo = getCompetitionLogo(match.competition);

  return (
    <li className={styles.matchCard}>
      <Link href={gameHref(match.id, locale)} prefetch={false}
        className={`grid items-center gap-3 px-2 py-2.5 hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-indigo-300 sm:gap-4 sm:px-3 ${archive ? 'grid-cols-[4.5rem_minmax(0,1fr)_2.25rem] sm:grid-cols-[7rem_minmax(0,1fr)_2.25rem]' : 'grid-cols-[3rem_minmax(0,1fr)_2.25rem] sm:grid-cols-[3.5rem_minmax(0,1fr)_2.25rem]'}`}>
        <div className="grid justify-items-start gap-1 text-xs text-slate-400 tabular-nums">
          <time dateTime={match.date}>{gameDate(match.date, locale)}</time>
          {archive && competition ? <span className="text-xs leading-tight text-slate-300 [overflow-wrap:anywhere]">{competition}</span> : null}
          {stage && <span className="text-xs text-slate-300">{stage}</span>}
          <div className="flex items-center gap-1.5">
            {logo && <Image src={logo} alt="" width={18} height={18} unoptimized={logo.startsWith('https://')}
              className="size-[18px] object-contain" />}
            {!archive && competition ? <span className="sr-only">{competition}</span> : null}
            {outcome && (
              <span className={`rounded px-1.5 py-0.5 text-[10px] leading-none font-semibold ${outcome.className}`}>
                <span aria-hidden="true">{outcome.code}</span>
                <span className="sr-only">{outcome.label}</span>
              </span>
            )}
          </div>
        </div>
        <div className="min-w-0">
          <TeamsAndScore match={match} locale={locale} />
          <MatchEvents match={match} locale={locale} className="mt-1.5" />
        </div>
        <RatingBadge rating={match.rating} locale={locale} />
        <span className="sr-only">{cardText[locale].details}</span>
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
