import { versionedChart } from '../lib/chartCache';
import type { Metadata } from 'next';
import { cache } from 'react';
import { ogAlternates, ogLocale, siteAlternates, type SiteLanguage } from '../lib/siteLanguages';
import { pressureChart, pressureHref, pressureReport } from '../lib/pressure';
import { foulMap } from '../lib/foulMap';
import { getPerformanceLog } from '../lib/queries/getMatchLog';
import { chartSummary, text } from './labels';

export type PressureProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export const readPressure = cache(async (query: PressureProps['searchParams']) => {
  const [matches, search] = await Promise.all([getPerformanceLog(), query]);
  if (!matches) return null;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(search)) if (typeof value === 'string') params.set(key, value);
  const report = pressureReport(matches, params);
  return { report, map: foulMap(matches, report.filters) };
});

export async function pressureMetadata({ searchParams }: PressureProps, locale: SiteLanguage): Promise<Metadata> {
  const report = (await readPressure(searchParams))?.report;
  const { metaTitle: title, description } = text[locale];
  const alternates = siteAlternates('/fouls-drawn', locale);
  const summary = report ? chartSummary(report, locale) : description;
  const images = report ? [{ url: versionedChart(pressureChart(locale, report.filters), report), width: 1200, height: 630, alt: summary, type: 'image/png' }]
    : ['/og-image.jpeg'];
  return {
    title, description, alternates,
    openGraph: {
      type: 'website', locale: ogLocale[locale], alternateLocale: ogAlternates(locale), siteName: 'Yamalverse',
      url: report ? pressureHref(locale, report.filters) : alternates.canonical,
      title, description: summary, images,
    },
    twitter: { card: 'summary_large_image', title, description: summary, images },
  };
}
