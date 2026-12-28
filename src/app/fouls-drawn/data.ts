import { chartVersion, versionedChart } from '../lib/chartCache';
import type { Metadata } from 'next';
import { cache } from 'react';
import { ogAlternates, ogLocale, siteAlternates, type SiteLanguage } from '../lib/siteLanguages';
import { pressureChart, pressureHref, pressureReport } from '../lib/pressure';
import { foulMap } from '../lib/foulMap';
import { foulMapChart, foulMapHref, readFoulSelection } from '../lib/foulShare';
import { foulMapSummary } from '../lib/foulShareReport';
import { getPerformanceLog } from '../lib/queries/getMatchLog';
import { chartSummary, text } from './labels';

export type PressureProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export const readPressure = cache(async (query: PressureProps['searchParams']) => {
  const [matches, search] = await Promise.all([getPerformanceLog(), query]);
  if (!matches) return null;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(search)) if (typeof value === 'string') params.set(key, value);
  const report = pressureReport(matches, params);
  const map = foulMap(matches, report.filters);
  const showMap = params.get('view') === 'map';
  const selection = readFoulSelection(showMap ? params : new URLSearchParams(), report.filters);
  return { report, map, selection, showMap, mapVersion: chartVersion(map) };
});

export async function pressureMetadata({ searchParams }: PressureProps, locale: SiteLanguage): Promise<Metadata> {
  const data = await readPressure(searchParams);
  const report = data?.report;
  const { metaTitle: title, description } = text[locale];
  const alternates = siteAlternates('/fouls-drawn', locale);
  const preview = data?.showMap ? foulMapSummary(data.map, data.selection, locale) : null;
  const summary = preview?.summary ?? (report ? chartSummary(report, locale) : description);
  const socialTitle = preview?.title ?? title;
  const image = data?.showMap
    ? preview?.total && foulMapChart(locale, data.selection) + '&v=' + data.mapVersion
    : report && versionedChart(pressureChart(locale, report.filters), report);
  const images = image ? [{ url: image, width: 1200, height: 630, alt: summary, type: 'image/png' }] : ['/og-image.jpeg'];
  return {
    title, description, alternates,
    openGraph: {
      type: 'website', locale: ogLocale[locale], alternateLocale: ogAlternates(locale), siteName: 'Yamalverse',
      url: data?.showMap ? foulMapHref(locale, data.selection) : report ? pressureHref(locale, report.filters) : alternates.canonical,
      title: socialTitle, description: summary, images,
    },
    twitter: { card: 'summary_large_image', title: socialTitle, description: summary, images },
  };
}
