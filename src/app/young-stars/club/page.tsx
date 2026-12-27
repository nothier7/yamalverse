import type { Metadata } from 'next';
import Link from 'next/link';
import { starClubArchive } from '../../lib/starClubArchive';
import { clubDate, clubQuery, clubReport, readClubSelection } from '../../lib/youngClub';
import StarHeader from '../StarHeader';
import ClubComparison from './ClubComparison';
import { getClubLineup } from './data';

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const path = '/young-stars/club';

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const [lineup, params] = await Promise.all([getClubLineup(), searchParams]);
  const alternates = { canonical: path };
  if (!lineup) return { title: 'Young Stars | Club goals', alternates, robots: { index: false } };
  const selection = readClubSelection(params, lineup);
  const report = clubReport(lineup, selection);
  const title = report.title + ' | Lamine Yamal vs ' +
    (selection.player === 'all' ? 'Young Stars' : report.rows[1].name);
  const description = report.summary + '. Competitive first-team appearances only.';
  const query = clubQuery(selection);
  const images = [{ url: path + '/preview?' + query, width: 1200, height: 630, type: 'image/png', alt: description }];
  return {
    title, description, alternates,
    openGraph: { type: 'website', siteName: 'Yamalverse', title, description, url: path + '?' + query, images },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}

export default async function Page({ searchParams }: Props) {
  const [lineup, params] = await Promise.all([getClubLineup(), searchParams]);
  const initial = lineup && readClubSelection(params, lineup);
  return (
    <main className="mx-auto max-w-5xl px-4 pt-7 pb-16 font-[family-name:var(--font-geist-sans)] text-white sm:px-6 sm:pt-10">
      <StarHeader scope="club">
        Compare Lamine Yamal’s club goals at the same age or after the same number of appearances.
      </StarHeader>
      {lineup && initial ? (
        <ClubComparison key={clubQuery(initial).toString()} initial={initial} lineup={lineup} />
      ) : (
        <p role="status">The club match logs are unavailable. Please try again later.</p>
      )}

      <section className="mt-9 grid gap-6 text-sm leading-6 text-slate-300 md:grid-cols-2 md:gap-12">
        <div>
          <h2 className="mb-2 text-xl font-semibold tracking-tight text-white">What counts?</h2>
          <p>
            We count competitive first-team appearances from each player’s club debut, including substitute
            appearances. We exclude friendlies, youth and reserve teams, internationals and shootout goals.
          </p>
          <p className="mt-3">
            Age means completed birthdays plus days. Matches on the cutoff date count. If only one player
            has a leap day in that year, the last day stops just before the next birthday.
          </p>
          <p className="mt-3">
            The slider stops where the shortest selected archive ends. Before a verified debut, a player has
            no appearances. We compare goal totals, not minutes or assists.
          </p>
        </div>
        <div>
          <h2 className="mb-2 text-xl font-semibold tracking-tight text-white">Match logs and coverage</h2>
          <ul className="divide-y divide-white/10 [&_a]:text-[#bcdcff] [&_a]:underline [&_a]:underline-offset-4 [&_a:hover]:text-white [&_li]:py-2">
            {lineup ? (
              <li>
                Lamine Yamal · <Link href="/matches?team=club">Barcelona</Link>
                <p>{lineup[0].matches.length} games through {clubDate(lineup[0].through)}</p>
              </li>
            ) : null}
            {starClubArchive.map(player => (
              <li key={player.id}>
                {player.name} · {player.clubs}
                <p>{player.matches.length} games through {clubDate(player.through)}
                  {player.sources.map(source => (
                    <span key={source.url}> · <a href={source.url}>{source.name}</a></span>
                  ))}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
