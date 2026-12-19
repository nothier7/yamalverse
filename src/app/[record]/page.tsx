import Link from 'next/link';
import type { Metadata } from 'next';
import { RECORDS, scoringLine, type RecordPage } from '../lib/competitionRecords';
import { getRecord } from '../lib/queries/getRecords';
import { summarizeTeamMatches } from '../lib/teamStats';
import RecordExplorer from '../competitions/RecordExplorer';

export const revalidate = 300;
export const dynamicParams = false;
type Props = { params: Promise<{ record: string }> };

export function generateStaticParams() {
  return RECORDS.map(page => ({ record: page.slug }));
}

function heading(page: RecordPage) {
  if (page.slug === 'finals') return 'Lamine Yamal in finals';
  if (page.slug === 'knockouts') return 'Lamine Yamal in knockout games';
  return `Lamine Yamal’s ${page.name} stats`;
}

function coverage(page: RecordPage) {
  if (page.slug === 'finals') return 'Finals he played for Barcelona and Spain. League titles and unused substitutes don’t count.';
  if (page.slug === 'knockouts') return 'Every elimination round, including finals. Both legs count as separate appearances.';
  if (page.slug === 'la-liga') return 'Barcelona’s league matches only. Select a season to see every appearance.';
  if (page.slug === 'champions-league') return 'Compare the group and league phases with the knockout rounds for Barcelona.';
  if (page.type === 'Club') return 'Barcelona appearances by season and cup round.';
  if (page.slug === 'nations-league') return 'Spain appearances in the league phase and knockout rounds, by calendar year.';
  return 'Spain appearances in the tournament proper. Qualifiers are counted separately.';
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { page, matches } = await getRecord((await params).record);
  const title = `${heading(page)}: Goals, Assists & Ratings`;
  const description = `Lamine Yamal has ${scoringLine(summarizeTeamMatches(matches))} in ${'key' in page ? page.name : page.name.toLowerCase()}. See each match, score, minutes and rating.`;
  const url = '/' + page.slug;
  const images = ['/og-image.jpeg'];
  return { title, description, alternates: { canonical: url },
    openGraph: { title, description, url, images },
    twitter: { card: 'summary_large_image', title, description, images } };
}

export default async function RecordPageView({ params }: Props) {
  const { page, matches } = await getRecord((await params).record);
  const isFinals = page.slug === 'finals';
  const isUcl = page.slug === 'champions-league';
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-7 text-white sm:px-6 sm:py-10">
      <nav aria-label="Competition navigation" className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-indigo-200">
        <Link href="/competitions" className="hover:underline">← All competitions</Link>
        {!isFinals && <Link href="/finals" className="hover:underline">Finals</Link>}
        {page.slug !== 'knockouts' && <Link href="/knockouts" className="hover:underline">Knockouts</Link>}
        {isFinals && <Link href="/honours" className="hover:underline">Trophy cabinet</Link>}
      </nav>
      <h1 className="mt-6 text-balance text-3xl font-semibold tracking-tight sm:text-4xl">{heading(page)}</h1>
      <p className="mt-2 text-lg font-medium text-slate-100">{scoringLine(summarizeTeamMatches(matches))}.</p>
      <p className="mt-1 text-sm leading-relaxed text-slate-300">{coverage(page)}</p>
      <RecordExplorer key={page.slug} page={page} matches={matches} />
      <div className="mt-7 flex flex-wrap justify-between gap-4 text-sm text-indigo-200">
        <Link href={isUcl ? '/insights/champions-league-knockouts' : isFinals ? '/insights/finals' : '/insights'} className="hover:underline">
          {isUcl ? 'Read the Champions League analysis' : isFinals ? 'Read the finals analysis' : 'More analysis'} →
        </Link>
        <Link href="/methodology" className="hover:underline">Sources & coverage</Link>
      </div>
    </main>
  );
}
