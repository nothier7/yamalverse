import { versionedChart } from '../../lib/chartCache';
import type { Metadata } from 'next';
import { cache } from 'react';
import { getMatchLog } from '../../lib/queries/getMatchLog';
import { evolution, evolutionHref, evolutionImage, evolutionPath, selection } from '../../lib/shotEvolution';
import { siteAlternates, ogAlternates, ogLocale, type SiteLanguage } from '../../lib/siteLanguages';
import { copy, distance, scope } from './labels';

export type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const load = cache(getMatchLog);

export async function readReport(searchParams: Props['searchParams']) {
  const [rows, query] = await Promise.all([load(), searchParams]);
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) if (typeof value === 'string') params.set(key, value);
  return evolution(rows ?? [], params);
}

export async function metadataFor({ searchParams }: Props, locale: SiteLanguage): Promise<Metadata> {
  const report = await readReport(searchParams);
  const t = copy(locale);
  const title = 'Lamine Yamal · ' + t.title;
  const description = report ? [title, scope(report, locale), t.distance,
    ...[report.from, report.to].map(p => p.key + ': ' + distance(p, locale))].join(' · ') : t.note;
  const alternates = siteAlternates(evolutionPath, locale);
  const images = report?.from.covered && report.to.covered
    ? [{ url: versionedChart(evolutionImage(locale, report), report), alt: description, width: 1200, height: 630, type: 'image/png' }]
    : ['/og-image.jpeg'];
  return { title, description, alternates, openGraph: {
    title, description, images, type: 'website', siteName: 'Yamalverse', locale: ogLocale[locale],
    alternateLocale: ogAlternates(locale), url: report ? evolutionHref(locale, selection(report)) : alternates.canonical,
  }, twitter: { title, description, images, card: 'summary_large_image' } };
}
