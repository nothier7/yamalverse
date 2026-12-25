import type { Metadata } from 'next';
import { unstable_cache } from 'next/cache';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { getArchiveView } from '../lib/matchArchive';
import { getMatchLog } from '../lib/queries/getMatchLog';
import MatchArchive from './MatchArchive';

const description = 'Browse Lamine Yamal’s Barcelona and Spain appearances, with scores, ratings, goals, assists and match-by-match stats.';
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// Cache the underlying log, never a user-supplied search or filter combination.
const cachedMatches = unstable_cache(async () => {
  const rows = await getMatchLog();
  if (rows === null) throw new Error('Match log unavailable');
  return rows;
}, ['match-archive-v1'], { revalidate: 300 });

const readMatches = cache(() => cachedMatches().catch(() => null));

async function readView(searchParams: Props['searchParams']) {
  const [matches, query] = await Promise.all([readMatches(), searchParams]);
  if (!matches) return null;
  const view = getArchiveView(matches, query);
  if (!view) notFound();
  return view;
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const view = await readView(searchParams);
  const url = view?.canonical ?? '/matches';
  const title = view && url !== '/matches' ? `Lamine Yamal Match Log · Page ${view.archive.page}` : 'Lamine Yamal Match Log';
  return {
    title, description,
    alternates: { canonical: url },
    openGraph: { title, description, url, images: ['/og-image.jpeg'] },
    twitter: { card: 'summary_large_image', title, description, images: ['/og-image.jpeg'] },
  };
}

export default async function MatchesPage({ searchParams }: Props) {
  const view = await readView(searchParams);
  return (
    <main className="mx-auto w-full max-w-4xl px-4 pb-16 pt-7 sm:px-6 sm:pt-11">
      <header className="mb-5 sm:mb-7">
        <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">Lamine Yamal match log</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-300 sm:text-base">
          Lamine Yamal’s appearances for Barcelona and Spain, newest first.
        </p>
        <nav aria-label="Related match records" className="mt-2 flex flex-wrap gap-x-5 text-sm font-medium text-indigo-200">
          <Link href="/seasons" className="py-1 hover:underline">Browse seasons →</Link>
          <Link href="/big-games" className="py-1 hover:underline">Explore Big Games →</Link>
        </nav>
      </header>
      {view === null ? (
        <p role="alert" className="rounded-xl border border-white/10 bg-slate-950/55 p-5 text-sm text-slate-300">
          The match log couldn’t be loaded. Try refreshing the page.
        </p>
      ) : <MatchArchive view={view} />}
    </main>
  );
}
