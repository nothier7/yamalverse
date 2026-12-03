import Image from 'next/image';
import Link from 'next/link';
import { Suspense } from 'react';
import { getMatchLog } from '../../lib/queries/getMatchLog';
import type { TeamStatsScope } from '../../lib/teamStats';
import { getTeamCrest } from '../teamCrests';
import TeamStatsExplorer from './TeamStatsExplorer';

const TEAMS = [
  { scope: 'Club', label: 'Barcelona', href: '/club' },
  { scope: 'International', label: 'Spain', href: '/international' },
];

export default async function TeamStatsPage({ scope }: { scope: TeamStatsScope }) {
  const matches = await getMatchLog();
  const team = scope === 'Club' ? 'Barcelona' : 'Spain';
  const crest = getTeamCrest(team);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-7 sm:px-6 sm:pt-11">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 sm:mb-7">
        <div className="flex items-center gap-3 sm:gap-4">
          {crest ? (
            <span className="grid size-11 shrink-0 place-items-center rounded-lg border border-white/10 bg-slate-950/50 sm:size-14">
              <Image src={crest} alt="" width={32} height={32} unoptimized={crest.startsWith('https://')}
                className="size-7 object-contain sm:size-8" />
            </span>
          ) : null}
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">{team} stats</h1>
            <p className="mt-1 text-sm text-slate-300">Lamine Yamal’s record by competition.</p>
          </div>
        </div>
        <nav aria-label="Team stats" className="flex items-center gap-1 rounded-lg border border-white/10 bg-slate-950/50 p-1">
          {TEAMS.map(({ scope: value, label, href }) => (
            <Link key={href} href={href} aria-current={scope === value ? 'page' : undefined}
              className="flex min-h-9 items-center rounded-md px-3 text-sm font-medium text-slate-300 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-indigo-300 aria-[current=page]:bg-indigo-300/15 aria-[current=page]:text-indigo-100">
              {label}
            </Link>
          ))}
        </nav>
      </header>
      {matches === null ? (
        <p role="alert" className="rounded-xl border border-white/10 bg-slate-950/55 p-5 text-sm text-slate-300">
          The match log couldn’t be loaded. Try refreshing the page.
        </p>
      ) : (
        <Suspense fallback={<p role="status" className="text-sm text-slate-300">Loading team stats…</p>}>
          <TeamStatsExplorer scope={scope} matches={matches
            .filter((match) => match.type === scope)
            .map(({ id, date, season, year, goals, assists, minutes, competition }) => (
              { id, date, season, year, goals, assists, minutes, competition }
            ))} />
        </Suspense>
      )}
    </main>
  );
}
