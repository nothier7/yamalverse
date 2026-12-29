import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import { copy as history, sheetDate } from '../availability/labels';
import { History } from '../calendar/Matchday';
import { labels } from '../calendar/labels';
import { matchdayText } from '../calendar/matchdayText';
import styles from '../calendar/Matchday.module.css';
import KickoffClock from '../components/KickoffClock';
import { matchdayLabels, SelectionNote } from '../components/MatchdayHeader';
import { LatestMatch } from '../components/RecentFormSection';
import TeamCrest from '../components/TeamCrest';
import { verifiedGap } from '../lib/availability';
import { fixtureReport } from '../lib/fixtureGuide';
import { competitionName, teamName } from '../lib/footballNames';
import { fixtureHref } from '../lib/kickoff';
import { getMatchdayHub, type Matchday } from '../lib/queries/getMatchday';
import { languageTag, localizedPath, ogAlternates, ogLocale, siteAlternates, type SiteLanguage } from '../lib/siteLanguages';
import { readMatches } from '../matches/readView';
import { hubText } from './text';
import FollowReport from './FollowReport';

export function matchdayMetadata(lang: SiteLanguage): Metadata {
  const { title, description } = hubText[lang];
  const alternates = siteAlternates('/matchday', lang);
  const images = ['/og-image.jpeg'];
  return {
    title, description, alternates,
    openGraph: { title, description, url: alternates.canonical, type: 'website', siteName: 'Yamalverse',
      locale: ogLocale[lang], alternateLocale: ogAlternates(lang), images },
    twitter: { title, description, card: 'summary_large_image', images },
  };
}

function Preview({ data, lang, last }: { data: Matchday; lang: SiteLanguage; last?: string }) {
  const { fixture, now, partial } = data;
  const t = matchdayLabels[lang];
  if (!fixture) return <section className={styles.board}>
    <h2 className={styles.heading}>{t.missing}</h2>
    <p className="mt-3 text-sm text-slate-300">{matchdayText[lang].unavailable}</p>
  </section>;
  const start = new Date(fixture.kickoff);
  const timeZone = 'Europe/Madrid';
  const day = start.toLocaleDateString(languageTag[lang], { weekday: 'short', day: 'numeric', month: 'short', timeZone });
  const time = start.toLocaleTimeString(languageTag[lang], { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone });
  const competition = competitionName(fixture.competition, lang);
  const home = teamName(fixture.home, lang);
  const away = teamName(fixture.away, lang);
  return <section className={styles.board}>
    <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium text-indigo-200">
      <h2>{partial ? t.listed : t.next}</h2>
      <a href={'https://www.espn.com/soccer/match/_/gameId/' + fixture.id}>{competition} ↗</a>
    </div>
    <Link href={fixtureHref(fixture.id, lang)} prefetch={false} className={styles.duel}>
      <span><TeamCrest team={fixture.home} size={56} />{home}</span>
      <span className="text-base font-normal text-slate-400">vs</span>
      <span><TeamCrest team={fixture.away} size={56} />{away}</span>
    </Link>
    <time dateTime={fixture.timed ? fixture.kickoff : fixture.kickoff.slice(0, 10)} className="mb-4 block text-center text-sm">
      {day} · {fixture.timed ? time + ' Madrid' : t.pending}
    </time>
    {fixture.timed && <KickoffClock fixture={fixture} initial={now} lang={lang} reminder={hubText[lang].reminder}
      title={home + ' – ' + away + ' · ' + competition} />}
    <p className="border-t border-white/10 pt-3 text-sm text-slate-200" role="status">
      <SelectionNote data={data} last={last} lang={lang} />
    </p>
  </section>;
}

type Current = NonNullable<Awaited<ReturnType<typeof getMatchdayHub>>['current']>;

function ReportStatus({ current, lang }: { current: Current; lang: SiteLanguage }) {
  const { event, selection } = current;
  const { fixture } = event;
  const final = event.kind === 'final';
  const separator = final ? (fixture.team === fixture.home
    ? event.teamScore + '–' + event.opponentScore : event.opponentScore + '–' + event.teamScore) : '–';
  return <section className="mb-5 border-b border-white/15 pb-4" role="status">
    <h2 className="mb-1 text-sm font-medium text-teal-200">{final ? hubText[lang].final : hubText[lang].pending}</h2>
    <Link className="text-xl font-semibold hover:underline" href={fixtureHref(fixture.id, lang)} prefetch={false}>
      {teamName(fixture.home, lang)} {separator} {teamName(fixture.away, lang)} →
    </Link>
    <p className="mt-1 text-sm text-slate-300">{selection === 'absent' ? matchdayLabels[lang].absent
      : selection === 'unused' ? history[lang].unused : matchdayText[lang].pending}</p>
  </section>;
}

export default async function MatchdayHub({ lang }: { lang: SiteLanguage }) {
  await connection();
  const [data, matches] = await Promise.all([getMatchdayHub(), readMatches()]);
  const { fixture, current, now } = data;
  const latest = matches?.at(-1);
  const gap = latest && verifiedGap(latest.date, now);
  const report = current && matches && fixtureReport(current.event, matches);
  const missed = current?.selection === 'absent' || current?.selection === 'unused';
  const calendar = localizedPath('/calendar', lang) ?? '/calendar';
  const availability = localizedPath('/availability', lang) ?? '/availability';
  // Never put a conflicting same-day row beside a pending result.
  const archive = current && !report
    ? matches?.filter(m => m.date < current.event.fixture.kickoff.slice(0, 10))
    : matches;
  const previous = archive?.at(-1);
  const preview = <Preview data={data} lang={lang} last={previous?.date} />;
  return <main className={styles.page}>
    <nav className="mb-5 flex flex-wrap items-center justify-between gap-2 text-sm font-medium text-teal-200">
      <Link className="py-2" href={calendar}>← {labels[lang].title}</Link>
      <Link className="py-2" href={availability}>{history[lang].title} →</Link>
    </nav>
    <h1 className="mb-5 text-3xl font-semibold tracking-tight sm:text-4xl">
      Lamine Yamal <span className="block text-indigo-200 sm:inline"><span className="hidden sm:inline">· </span>{hubText[lang].label}</span>
    </h1>
    {current && <FollowReport kickoff={current.event.fixture.kickoff} verified={Boolean(report || (missed && current.event.kind === 'final'))} />}
    {current && !report && <ReportStatus current={current} lang={lang} />}
    <div className={report ? styles.resultFirst : styles.previewFirst}>
      {!report && preview}
      <div>
        <LatestMatch match={report ?? previous} locale={lang} loading={false}
          error={!matches ? matchdayText[lang].archiveError : null} />
        {gap && !report && previous === latest &&
          <Link href={availability + '?view=missed'} className={styles.gap}>
            <span>{history[lang].gap}: <strong>{gap.count}</strong>
              <span className="mt-1 block text-xs text-slate-300">{history[lang].through} <time dateTime={gap.through}>{sheetDate(gap.through, lang)}</time></span>
            </span>
            <span aria-hidden>→</span>
          </Link>}
      </div>
      {report && preview}
    </div>
    {fixture && archive && <History fixture={fixture} matches={archive} lang={lang} eligible={data.selection !== 'absent'} />}
  </main>;
}
