import { versionedChart } from '../lib/chartCache';
import type { Metadata } from 'next';
import { ogAlternates, ogLocale, siteAlternates, type SiteLanguage } from '../lib/siteLanguages';
import { copy } from './copy';
import { getShootingLog } from '../lib/queries/getMatchLog';
import { chartHref, shootingHref, shootingReport } from '../lib/shooting';
import { caption } from './labels';

export type ShootingProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function readShooting(search: ShootingProps['searchParams']) {
  const [rows, query] = await Promise.all([getShootingLog(), search]);
  if (!rows?.length) return null;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) if (typeof v === 'string') params.set(k, v);
  return shootingReport(rows, params);
}

export async function shootingMetadata({ searchParams }: ShootingProps, locale: SiteLanguage): Promise<Metadata> {
  const report = await readShooting(searchParams);
  const { metaTitle: title, description } = copy[locale];
  const alternates = siteAlternates('/shooting', locale);
  const summary = report ? caption(report, locale) : description;
  const images = report
    ? [{ url: versionedChart(chartHref(locale, report.filters), report), alt: summary, type: 'image/png', width: 1200, height: 630 }]
    : ['/og-image.jpeg'];
  return {
    title, description, alternates,
    openGraph: { type: 'website', locale: ogLocale[locale], alternateLocale: ogAlternates(locale),
      siteName: 'Yamalverse', url: report ? shootingHref(locale, report.filters) : alternates.canonical,
      title, description: summary, images },
    twitter: { card: 'summary_large_image', title, description: summary, images },
  };
}
