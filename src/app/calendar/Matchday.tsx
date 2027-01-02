import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { cache } from 'react';
import KickoffClock from '../components/KickoffClock';
import MatchEvents from '../components/MatchEvents';
import { matchdayLabels, SelectionNote } from '../components/MatchdayHeader';
import RatingBadge from '../components/RatingBadge';
import TeamCrest from '../components/TeamCrest';
import { names, shortDate } from '../lib/careerRaceLabels';
import { fixtureGuide, fixtureReport } from '../lib/fixtureGuide';
import { competitionName, teamName } from '../lib/footballNames';
import { calendarSource, fixtureHref } from '../lib/kickoff';
import { validEventId, type Fixture } from '../lib/matchday';
import { readMatchScore } from '../lib/matchSummary';
import type { MatchLogRow } from '../lib/queries/getMatchLog';
import { getFixtureEvent } from '../lib/queries/getMatchday';
import { languageTag, localizedPath, ogAlternates, ogLocale, siteAlternates, type SiteLanguage } from '../lib/siteLanguages';
import { summarizeTeamMatches } from '../lib/teamStats';
import { cardText, gameDate, gameHref, gameOutcome } from '../localizedGames/matchText';
import { readMatches } from '../matches/readView';
import ShareOpponent from '../opponents/ui/ShareOpponent';
import { labels } from './labels';
import { copy as availabilityText } from '../availability/labels';
import { matchdayText } from './matchdayText';
import styles from './Matchday.module.css';

export type FixtureProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const loadEvent = cache(async (id: string) => ({ event: await getFixtureEvent(id), now: Date.now() }));

function matchup(fixture: Fixture, lang: SiteLanguage) {
  return teamName(fixture.home, lang) + ' – ' + teamName(fixture.away, lang);
}

export async function fixtureMetadata({ params }: FixtureProps, lang: SiteLanguage): Promise<Metadata> {
  const { id } = await params;
  const { event } = await loadEvent(id);
  if (!event) return { title: labels[lang].title, robots: { index: false } };
  const { fixture } = event;
  const title = matchup(fixture, lang) + ' · Lamine Yamal · ' + gameDate(fixture.kickoff, lang, true);
  const copy = matchdayText[lang];
  const description = [matchup(fixture, lang), competitionName(fixture.competition, lang), copy.history, copy.recent].join(' · ');
  const alternates = siteAlternates(fixtureHref(id, 'en'), lang);
  const images = ['/og-image.jpeg'];
  return {
    title, description, alternates, robots: event.kind === 'upcoming' ? undefined : { index: false },
    openGraph: { title, description, url: alternates.canonical, type: 'website', siteName: 'Yamalverse',
      locale: ogLocale[lang], alternateLocale: ogAlternates(lang), images },
    twitter: { title, description, card: 'summary_large_image', images },
  };
}

function Performances({ rows, lang, vs }: { rows: MatchLogRow[]; lang: SiteLanguage; vs: boolean }) {
  if (!rows.length) return <p className="mt-3 text-sm text-slate-300">{matchdayText[lang].empty}</p>;
  const t = labels[lang];
  return <ul className="mt-3 text-sm">
    {rows.map(match => {
      const result = gameOutcome(match.result_outcome, lang);
      const score = readMatchScore(match.result_score);
      return <li key={match.id}>
        <Link href={gameHref(match.id, lang)} prefetch={false} className={styles.performance}>
          <div>
            <time className="mb-1 block text-xs text-slate-300" dateTime={match.date}>{shortDate(match.date, lang)}</time>
            {vs ? competitionName(match.competition, lang) : teamName(match.opponent, lang)}
          </div>
          <div className="grid justify-items-end gap-1">
            {result && score && <span className={'rounded px-1.5 text-xs tabular-nums ' + result.className}>
              {result.label} · {score.teamScore}–{score.opponentScore}
            </span>}
            <MatchEvents match={match} showCards={false} locale={lang} className="justify-end" />
            {(match.goals === null || match.assists === null) &&
              <span className="text-xs text-slate-300">{t.ga}: {match.goals ?? '–'} + {match.assists ?? '–'}</span>}
          </div>
          <RatingBadge rating={match.rating} locale={lang} />
          <span aria-hidden className="text-teal-200">→</span>
        </Link>
      </li>;
    })}
  </ul>;
}

export function History({ fixture, matches, lang, eligible }: {
  fixture: Fixture; matches: MatchLogRow[]; lang: SiteLanguage; eligible: boolean;
}) {
  const { meetings, opponent, recent, targets } = fixtureGuide(fixture, matches);
  const summary = summarizeTeamMatches(meetings);
  const t = labels[lang];
  const copy = matchdayText[lang];
  const stats = { ...names[lang], contributions: t.ga, appearances: t.matches };
  return <>
    {eligible && targets.length > 0 && <section className={styles.targets}>
      <h2 className="text-sm font-medium text-amber-200">{copy.milestones}</h2>
      {targets.map(target => <div key={target.stat} className="flex flex-wrap items-baseline gap-x-3 text-sm">
        {stats[target.stat]}
        <strong className="text-lg tabular-nums">{target.count} / {target.target}</strong>
        <span className="text-slate-300">{copy.needed}: {target.remaining}</span>
      </div>)}
    </section>}
    <div className="mt-8 grid gap-8 md:grid-cols-2 lg:gap-12">
      <section>
        <h2 className={styles.heading}>Yamal vs {teamName(opponent, lang)}</h2>
        {meetings.length > 0 && <dl className="my-5 flex flex-wrap justify-between gap-3">
          {[[t.matches, meetings.length], [t.goals, summary.goals], [t.assists, summary.assists], [t.minutes, summary.minutes]]
            .map(([label, value]) => <div key={label}>
              <dt className="text-xs text-slate-300">{label}</dt>
              <dd className="mt-1 text-2xl font-semibold tracking-tight">{value ?? '–'}</dd>
            </div>)}
        </dl>}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm text-slate-300">{copy.history}</h3>
          <ShareOpponent opponent={opponent} matches={meetings} locale={lang} />
        </div>
        <Performances rows={meetings} lang={lang} vs />
      </section>
      <section>
        <h2 className={styles.heading}>{copy.recent} · {teamName(fixture.team, lang)}</h2>
        <Performances rows={recent} lang={lang} vs={false} />
      </section>
    </div>
  </>;
}

export default async function Matchday({ params, searchParams, lang }: FixtureProps & { lang: SiteLanguage }) {
  const { id } = await params;
  if (!validEventId(id)) notFound();
  const [{ event, now }, matches, query] = await Promise.all([loadEvent(id), readMatches(), searchParams]);
  const report = event && matches && fixtureReport(event, matches);
  if (report) {
    const reminder = query.utm_source === 'calendar' && query.utm_medium === 'reminder';
    redirect(gameHref(report.id, lang) + (reminder ? calendarSource : ''));
  }
  const copy = matchdayText[lang];
  const t = matchdayLabels[lang];
  const links = <nav className="mb-4 flex flex-wrap justify-between gap-3 text-sm font-medium text-teal-200">
    <Link className="py-2" href={localizedPath('/calendar', lang) ?? '/calendar'}>← {labels[lang].title}</Link>
    <Link className="py-2" href={localizedPath('/matches', lang) ?? '/matches'}>{cardText[lang].all} →</Link>
  </nav>;
  if (!event) return <main className={styles.page}>
    {links}<h1 className={styles.heading}>{t.missing}</h1><p className="mt-3">{copy.unavailable}</p>
  </main>;
  const { fixture } = event;
  const date = new Date(fixture.kickoff);
  const timeZone = 'Europe/Madrid';
  const day = date.toLocaleDateString(languageTag[lang], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone });
  const time = date.toLocaleTimeString(languageTag[lang], { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone });
  const competition = competitionName(fixture.competition, lang);
  return <main className={styles.page}>
    {links}
    <header className={styles.board}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium text-indigo-200">
        <span>Lamine Yamal · {competition}</span>
        <a href={'https://www.espn.com/soccer/match/_/gameId/' + fixture.id}>ESPN ↗</a>
      </div>
      <h1 className={styles.matchup}>
        <span><TeamCrest team={fixture.home} size={48} />{teamName(fixture.home, lang)}</span>
        <span className="text-base font-normal text-slate-400">vs</span>
        <span><TeamCrest team={fixture.away} size={48} />{teamName(fixture.away, lang)}</span>
      </h1>
      <time className="mb-4 block text-center text-sm text-slate-200" dateTime={fixture.timed ? fixture.kickoff : fixture.kickoff.slice(0, 10)}>
        {day} · {fixture.timed ? time + ' Madrid' : t.pending}
      </time>
      {fixture.timed && <KickoffClock fixture={fixture} initial={now} lang={lang}
        title={matchup(fixture, lang) + ' · ' + competition} />}
      <div className="border-t border-white/10 pt-4 text-center text-sm text-slate-200" role="status">
        {event.kind === 'upcoming'
          ? <SelectionNote data={{ fixture, selection: event.selection, now, partial: false }} last={matches?.at(-1)?.date} lang={lang} />
          : event.kind === 'final' && (event.participation === 'absent' || event.participation === 'unused')
            ? availabilityText[lang][event.participation] : copy.pending}
      </div>
    </header>
    {matches ? <History fixture={fixture} lang={lang} matches={matches}
      eligible={event.kind === 'upcoming' && event.selection !== 'absent'} />
      : <p className="mt-6" role="alert">{copy.archiveError}</p>}
  </main>;
}
