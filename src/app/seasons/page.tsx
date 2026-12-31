import Link from 'next/link';
import TeamCrest from '../components/TeamCrest';
import { getRecordArchive } from '../lib/queries/getRecords';
import { buildSeasonArchive } from '../lib/seasonArchive';
import { seasonMetadata } from './metadata';
import { textLink } from './SeasonTable';
import SeasonIndex from './SeasonIndex';
import ArchiveRace from './ArchiveRace';

export const revalidate = 300;
export const metadata = seasonMetadata({
  title: 'Lamine Yamal Stats by Season: Barcelona & Spain',
  description: 'Compare Lamine Yamal’s goals, assists, appearances and minutes by Barcelona season and Spain calendar year. Open any period for match ratings and results.',
  url: '/seasons',
});

export default async function SeasonsPage() {
  const archive = buildSeasonArchive(await getRecordArchive());
  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-7 sm:px-6 sm:pt-11">
      <header className="mb-8">
        <h1 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">Lamine Yamal stats by season</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
          Barcelona stats cover competitive club matches. Spain stats follow the calendar year and include senior friendlies.
        </p>
      </header>
      {(['Club', 'International'] as const).map(scope => {
        const periods = archive.filter(period => period.scope === scope);
        if (!periods.length) return null;
        const club = scope === 'Club';
        const team = periods[0].team;
        const unit = club ? 'seasons' : 'years';
        return (
          <section key={scope} aria-labelledby={unit} className="mb-8">
            <div className="mb-1 flex flex-wrap items-center justify-between gap-x-4">
              <h2 id={unit} className="flex items-center gap-2.5 text-lg font-semibold tracking-tight sm:text-xl">
                <TeamCrest team={team} size={28} /> {team}
              </h2>
              <div className="flex flex-wrap items-center gap-x-4">
                <ArchiveRace periods={periods} />
                <Link href={club ? '/club?view=compare' : '/international?view=compare'} className={`py-3 text-sm ${textLink}`}>
                  Compare {unit} →
                </Link>
              </div>
            </div>
            <SeasonIndex heading={club ? 'Season' : 'Calendar year'}
              rows={periods.map(({ label, slug, totals }) => ({ label, totals, href: `/seasons/${slug}` }))} />
          </section>
        );
      })}
      <footer className="flex flex-wrap justify-between gap-3 border-t border-white/15 pt-4 text-sm text-slate-300">
        <p>G+A combines goals and <Link href="/methodology#assists" className={textLink}>assists</Link>. A dash means unavailable.</p>
        <Link href="/records#milestone-countdown" className={textLink}>Milestone countdown →</Link>
      </footer>
    </main>
  );
}
