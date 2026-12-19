import type { Metadata } from 'next';
import { unstable_cache } from 'next/cache';
import { readSnapshot } from '../lib/pitchStore';
import { readView } from '../lib/topRight';
import Explorer from './Explorer';

const title = 'Top Right Lamine: Yamal vs Europe’s Top 5 Leagues';
const description = 'Compare Lamine Yamal with players in Europe’s top five leagues. Explore dribbles, chances created, goals and assists on shareable scatter plots and radar charts.';
export const metadata: Metadata = {
  title, description,
  alternates: { canonical: '/top-right-lamine' },
  openGraph: { title, description, url: '/top-right-lamine', images: ['/og-image.jpeg'] },
  twitter: { card: 'summary_large_image', title, description, images: ['/og-image.jpeg'] },
};

const cachedSnapshot = unstable_cache(readSnapshot, ['top-right-v1'], {
  revalidate: 300, tags: ['top-right'],
});

export default async function Page({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    if (typeof value === 'string') query.set(key, value);
  }
  const view = readView(query);
  const snapshot = await cachedSnapshot(view.season,view.league === 'La Liga').catch(() => null);
  if (!snapshot) return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-semibold">Top Right Lamine</h1>
      <p className="mt-3" role="alert">This season’s comparison is unavailable. Please try again shortly.</p>
    </main>
  );
  return <Explorer key={query.toString()} snapshot={snapshot} initialView={view} />;
}
