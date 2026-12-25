import type { Metadata } from 'next';
import Link from 'next/link';
import { localeAlternates } from '../lib/locale';
import MatchArchive from './MatchArchive';
import { readView, type MatchIndexProps } from './readView';

const description = 'Browse Lamine Yamal’s Barcelona and Spain appearances, with scores, ratings, goals, assists and match-by-match stats.';

export async function generateMetadata({ searchParams }: MatchIndexProps): Promise<Metadata> {
  const view = await readView(searchParams, 'en');
  const url = view?.canonical ?? '/matches';
  const title = view && url !== '/matches' ? `Lamine Yamal Match Log · Page ${view.archive.page}` : 'Lamine Yamal Match Log';
  return {
    title, description,
    alternates: localeAlternates(url, 'en'),
    openGraph: { title, description, url, images: ['/og-image.jpeg'] },
    twitter: { card: 'summary_large_image', title, description, images: ['/og-image.jpeg'] },
  };
}

export default async function MatchesPage({ searchParams }: MatchIndexProps) {
  const view = await readView(searchParams, 'en');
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
          <Link href="/methodology#coverage" className="py-1 hover:underline">Stat coverage →</Link>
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
