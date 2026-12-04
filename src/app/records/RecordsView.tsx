import { ArrowDown, ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import { recordAge, recordMatchHref, type RecordMatch } from '../lib/recordMilestones';
import { recordGroups, type Milestone } from './recordsData';

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });
const linkStyle = 'rounded-sm font-medium text-indigo-200 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300';
const featured = recordGroups.flatMap(({ entries }) => entries.filter(({ feature }) => feature));
const sources = [
  { name: 'FC Barcelona', href: 'https://www.fcbarcelona.com/en/football/first-team/news/4032517/all-lamine-yamals-records' },
  { name: 'UEFA', href: 'https://www.uefa.com/uefachampionsleague/news/0299-1da96484ee13-427fe7a11603-1000--lamine-yamal-barcelona-and-spain-star-s-champions-league-/' },
  { name: 'FIFA', href: 'https://tickets.fifa.com/organisation/news/spain-crowned-world-cup-2026-champions-new-york-new-jersey' },
  { name: 'Ballon d’Or', href: 'https://ballondor.com/news/posts/the-nominees-and-winners-of-the-ballon-dor-who-will-play-in-the-final-between-argentina-and-spain' },
];

function Age({ date }: { date: string }) {
  const { years, days } = recordAge(date);
  return <>{years} years, {days} {days === 1 ? 'day' : 'days'}</>;
}

function EventContext({ event, matches }: { event: Milestone['event']; matches: readonly RecordMatch[] }) {
  const label = event.kind === 'fixture' ? `vs ${event.displayOpponent}` : event.label;
  const date = dateFormat.format(new Date(event.date));
  const href = event.kind === 'fixture' ? recordMatchHref(event, matches) : null;

  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs text-slate-300 sm:flex-col">
      {href ? (
        <Link href={href} prefetch={false} aria-label={`Match stats ${label} on ${date}`} className={`inline-flex items-center gap-1 ${linkStyle}`}>
          {label} <ArrowUpRight className="size-3 shrink-0" aria-hidden="true" />
        </Link>
      ) : <span>{label}</span>}
      <time dateTime={event.date}>{date}</time>
    </div>
  );
}

export default function RecordsView({ matches }: { matches: readonly RecordMatch[] }) {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-7 sm:px-6 sm:pt-11">
      <header className="mb-7 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">Lamine Yamal records</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">The ages and matches behind his Barcelona and Spain milestones.</p>
        </div>
        <Link href="/honours" className={`inline-flex items-center gap-1 text-sm ${linkStyle}`}>
          Trophies and awards <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </Link>
      </header>

      <nav aria-label="Jump to a records group" className="mb-5 flex flex-wrap gap-2">
        {recordGroups.map(({ id, title }) => (
          <a key={id} href={`#${id}`} className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-slate-600 bg-[#111635] px-3 text-xs font-medium text-slate-200 hover:border-indigo-300 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300 sm:text-sm">
            {title} <ArrowDown className="size-3 text-indigo-200" aria-hidden="true" />
          </a>
        ))}
      </nav>

      <section aria-labelledby="standout-records" className="mb-6 overflow-hidden rounded-xl border border-slate-700 bg-[#111635] sm:mb-8">
        <h2 id="standout-records" className="border-b border-slate-700 px-4 py-3 text-sm font-semibold text-white sm:px-5">Standout records</h2>
        <ul className="grid divide-y divide-slate-700 md:grid-cols-3 md:divide-x md:divide-y-0">
          {featured.map(({ title, event, feature }) => (
            <li key={title} className="flex flex-col px-4 py-4 sm:px-5 md:py-5">
              <p className="text-xs font-medium text-indigo-200">{feature}</p>
              <h3 className="mt-1.5 font-semibold leading-snug text-white">{title}</h3>
              <p className="mt-2 text-lg font-semibold tracking-tight text-white tabular-nums md:mt-auto md:pt-3"><Age date={event.date} /></p>
              <div className="mt-1.5"><EventContext event={event} matches={matches} /></div>
            </li>
          ))}
        </ul>
      </section>

      <div className="space-y-5">
        {recordGroups.map(({ id, title, entries }) => (
          <section key={id} id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-20 overflow-hidden rounded-xl border border-slate-700 bg-[#111635] target:border-indigo-300/70">
            <div className="flex items-baseline justify-between gap-3 border-b border-slate-700 bg-[#181f42] px-4 py-3 sm:px-5">
              <h2 id={`${id}-heading`} className="font-semibold text-white">{title}</h2>
              <span className="text-xs text-slate-300">{entries.length} milestones</span>
            </div>
            <ul className="divide-y divide-slate-800">
              {entries.map(({ title, event }) => (
                <li key={title} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-1 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_8.5rem_10rem] sm:gap-x-4 sm:px-5 lg:grid-cols-[minmax(0,1fr)_9rem_12rem]">
                  <p className="text-sm font-medium leading-snug text-white">{title}</p>
                  <p className="text-right text-xs text-slate-200 tabular-nums sm:text-left sm:text-sm"><Age date={event.date} /></p>
                  <div className="col-span-2 sm:col-span-1"><EventContext event={event} matches={matches} /></div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <footer className="mt-6 text-xs leading-relaxed text-slate-300">
        <p>Ages are measured on the day of the match or award.</p>
        <ul aria-label="Record sources" className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          {sources.map(({ name, href }) => <li key={name}><a href={href} className={linkStyle}>{name}</a></li>)}
        </ul>
      </footer>
    </main>
  );
}
