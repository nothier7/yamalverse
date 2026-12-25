import { notFound } from 'next/navigation';
import { cache } from 'react';
import { getRecordArchive } from '../lib/queries/getRecords';
import { buildSeasonArchive } from '../lib/seasonArchive';

export type SeasonProps = { params: Promise<{ slug: string }> };

export async function seasonParams() {
  return buildSeasonArchive(await getRecordArchive()).map(({ slug }) => ({ slug }));
}

export const getSeason = cache(async (slug: string) => {
  if (!/^(?:\d{4}-\d{2}|spain-\d{4})$/.test(slug)) notFound();
  const archive = buildSeasonArchive(await getRecordArchive());
  const season = archive.find(period => period.slug === slug);
  if (!season) notFound();
  return { season, periods: archive.filter(period => period.scope === season.scope) };
});
