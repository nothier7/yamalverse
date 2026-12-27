import { versionedChart } from '../lib/chartCache';
import type { Metadata } from 'next';
import { ogAlternates, ogLocale, siteAlternates, type SiteLanguage } from '../lib/siteLanguages';
import { getPassingLog } from '../lib/queries/getMatchLog';
import { passingImage, passingHref, passingReport } from '../lib/passing';
import { caption, labels } from './labels';

export type PassingProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function readPassing(search: PassingProps['searchParams']) {
  const [rows, query] = await Promise.all([getPassingLog(), search]);
  if (!rows?.length) return null;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) if (typeof v === 'string') params.set(k, v);
  return passingReport(rows, params);
}

export async function passingMetadata({ searchParams }: PassingProps, locale: SiteLanguage): Promise<Metadata> {
  const report = await readPassing(searchParams);
  const { title, description } = labels[locale];
  const alternates = siteAlternates('/passing', locale);
  const summary = report ? caption(report, locale) : description;
  const images = report
    ? [{ url: versionedChart(passingImage(locale, report.filters), report), alt: summary, type: 'image/png', width: 1200, height: 630 }]
    : ['/og-image.jpeg'];
  return {
    title, description, alternates,
    openGraph: { type: 'website', locale: ogLocale[locale], alternateLocale: ogAlternates(locale),
      siteName: 'Yamalverse', url: report ? passingHref(locale, report.filters) : alternates.canonical,
      title, description: summary, images },
    twitter: { card: 'summary_large_image', title, description: summary, images },
  };
}
