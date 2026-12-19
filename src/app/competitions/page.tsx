import type { Metadata } from 'next';
import Link from 'next/link';
import TeamCrest from '../components/TeamCrest';
import { COMPETITIONS } from '../lib/competitionRecords';
import { competitionLabel } from '../lib/progression';
import { getRecordArchive } from '../lib/queries/getRecords';
import { summarizeCompetitions, teamMatchesHref } from '../lib/teamStats';

const title = 'Lamine Yamal Stats by Competition';
const description = 'Compare Lamine Yamal’s Barcelona and Spain appearances, goals and assists by competition, from La Liga to the World Cup.';
const url = '/competitions';
const images = ['/og-image.jpeg'];
export const metadata: Metadata = { title, description, alternates: { canonical: url },
  openGraph: { title, description, url, images }, twitter: { card: 'summary_large_image', title, description, images } };
export const revalidate = 300;

export default async function Competitions() {
  const archive = await getRecordArchive();
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-9 text-white sm:px-6">
      <h1 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">Lamine Yamal by competition</h1>
      <p className="mt-2 text-sm text-slate-300">Choose a competition to explore his match record, or follow a round across tournaments.</p>
      <nav aria-label="Across competitions" className="mt-4 flex flex-wrap gap-x-6 text-sm font-medium text-indigo-200">
        <Link href="/finals" className="py-2 hover:underline">Finals →</Link>
        <Link href="/knockouts" className="py-2 hover:underline">Knockouts →</Link>
        <Link href="/big-games" className="py-2 hover:underline">Big Games →</Link>
      </nav>
      {(['Club', 'International'] as const).map(type => {
        const team = type === 'Club' ? 'Barcelona' : 'Spain';
        const rows = summarizeCompetitions(archive.filter(row => row.type === type));
        return (
          <section key={type} className="mt-7">
            <h2 className="mb-3 flex items-center gap-3 text-xl font-semibold"><TeamCrest team={team} size={30} />{team}</h2>
            <table className="w-full text-right text-sm tabular-nums">
              <caption className="sr-only">{team} appearances, goals and assists</caption>
              <thead className="text-xs text-slate-300"><tr>
                {['Competition', 'Apps', 'Goals', 'Assists', 'G+A'].map(label =>
                  <th key={label} scope="col" className="px-1 py-2 font-medium first:text-left">{label}</th>)}
              </tr></thead>
              <tbody className="divide-y divide-white/10 border-y border-white/15">
                {rows.map(row => {
                  const profile = COMPETITIONS.find(item => item.key === row.competition && item.type === type);
                  const href = profile ? '/' + profile.slug : teamMatchesHref(type, null, row.competition ?? undefined);
                  return (
                    <tr key={row.competition} className="relative hover:bg-white/5">
                      <th scope="row" className="px-1 py-4 text-left font-medium">
                        <Link href={href} className="text-indigo-200 after:absolute after:inset-0 hover:underline">
                          {profile?.name ?? competitionLabel(row.competition ?? 'Unspecified')} ↗
                        </Link>
                      </th>
                      {[row.appearances, row.goals, row.assists, row.contributions].map((value, index) =>
                        <td className="px-1 last:font-semibold" key={index}>{value ?? '–'}</td>)}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        );
      })}
      <p className="mt-6 text-sm text-slate-300">G+A is goals plus assists. Qualifiers and friendlies open in the match log. <Link href="/methodology" className="text-indigo-200 hover:underline">Sources & coverage →</Link></p>
    </main>
  );
}
