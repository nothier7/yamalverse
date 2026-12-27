import { versionedChart } from '../../lib/chartCache';
import type { Metadata } from 'next';
import { cache } from 'react';
import { expectedHref, expectedImage, expectedReport, reportPath } from '../../lib/expectedReport';
import { getShootingLog } from '../../lib/queries/getMatchLog';
import { ogAlternates, ogLocale, siteAlternates, type SiteLanguage } from '../../lib/siteLanguages';
import { caption, text } from './labels';

export type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export const readExpected = cache(async (search: Props['searchParams']) => {
  const [rows, query] = await Promise.all([getShootingLog(), search]);
  if (!rows?.length) return null;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) if (typeof value === 'string') params.set(key, value);
  return expectedReport(rows, params);
});

export async function expectedMetadata({ searchParams }: Props, locale: SiteLanguage): Promise<Metadata> {
  const report = await readExpected(searchParams);
  const title = 'Lamine Yamal xG & xA · ' + text[locale].title;
  const description = text[locale].intro;
  const alternates = siteAlternates(reportPath, locale);
  const summary = report ? caption(report, locale) : description;
  const images = report
    ? [{ url: versionedChart(expectedImage(locale, report.filters), report), alt: summary, type: 'image/png', width: 1200, height: 630 }]
    : ['/og-image.jpeg'];
  return {
    title, description, alternates,
    openGraph: { type: 'website', locale: ogLocale[locale], alternateLocale: ogAlternates(locale),
      siteName: 'Yamalverse', url: report ? expectedHref(locale, report.filters) : alternates.canonical,
      title, description: summary, images },
    twitter: { card: 'summary_large_image', title, description: summary, images },
  };
}
