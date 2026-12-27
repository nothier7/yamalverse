import { unstable_cache } from 'next/cache';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import type { SiteLanguage } from '../lib/siteLanguages';
import { getArchiveView } from '../lib/matchArchiveResults';
import { getMatchLog } from '../lib/queries/getMatchLog';

export type MatchIndexProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// Cache the underlying log, never a user-supplied search or filter combination.
const cachedMatches = unstable_cache(async () => {
  const rows = await getMatchLog();
  if (rows === null) throw new Error('Match log unavailable');
  return rows;
}, ['match-archive-v1'], { revalidate: 300 });

export const readMatches = cache(() => cachedMatches().catch(() => null));

export async function readView(searchParams: MatchIndexProps['searchParams'], locale: SiteLanguage) {
  const [matches, query] = await Promise.all([readMatches(), searchParams]);
  if (!matches) return null;
  const view = getArchiveView(matches, query, locale);
  if (!view) notFound();
  return view;
}
