import Link from 'next/link';
import { matchdayLabels } from '../components/MatchdayHeader';
import TeamCrest from '../components/TeamCrest';
import { competitionName, teamName } from '../lib/footballNames';
import { fixtureHref } from '../lib/kickoff';
import type { MatchScope } from '../lib/matchArchive';
import { getSchedule } from '../lib/queries/getMatchday';
import { languageTag, type SiteLanguage } from '../lib/siteLanguages';
import { matchdayText } from './matchdayText';

export default async function UpcomingFixtures({ lang, scope }: { lang: SiteLanguage; scope: MatchScope }) {
  const { fixtures } = await getSchedule();
  const games = fixtures.filter(f => scope === 'all' || f.team === (scope === 'Club' ? 'Barcelona' : 'Spain'));
  const copy = matchdayText[lang];
  const cards = games.map(fixture => {
    const date = new Date(fixture.kickoff).toLocaleString(languageTag[lang], {
      day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Madrid',
      ...(fixture.timed ? { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' } : {}),
    });
    return <Link key={fixture.id} prefetch={false} href={fixtureHref(fixture.id, lang)}
      className="border-t border-slate-700 py-3 text-sm hover:text-teal-200 focus-visible:outline-2 focus-visible:outline-teal-200">
      <div className="flex justify-between gap-2 text-xs text-slate-300">
        {competitionName(fixture.competition, lang)} <span className="text-teal-200" aria-hidden>→</span>
      </div>
      <div className="my-2 flex flex-wrap gap-x-2 gap-y-1 font-semibold">
        {[fixture.home, fixture.away].map((name, index) => <span key={name} className="inline-flex items-center gap-1.5">
          {index === 1 && <span className="mr-0.5 text-slate-400">–</span>}
          <TeamCrest team={name} size={18} /> {teamName(name, lang)}
        </span>)}
      </div>
      <time className="text-xs text-slate-300" dateTime={fixture.timed ? fixture.kickoff : fixture.kickoff.slice(0, 10)}>
        {date} · {fixture.timed ? 'Madrid' : matchdayLabels[lang].pending}
      </time>
    </Link>;
  });
  const grid = 'grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3';
  return <section className="mt-7">
    <h2 className="mb-3 text-lg font-semibold tracking-tight">{copy.upcoming}</h2>
    {cards.length ? <div className={grid}>{cards.slice(0, 3)}</div>
      : <p className="text-sm text-slate-300">{matchdayLabels[lang].missing}</p>}
    {cards.length > 3 && <details>
      <summary className="min-h-11 w-fit cursor-pointer py-3 text-sm font-medium text-teal-200 hover:underline">
        {copy.more} ({cards.length - 3})
      </summary>
      <div className={grid}>{cards.slice(3)}</div>
    </details>}
  </section>;
}
