import { versionedChart } from '../lib/chartCache';
import { cache } from 'react';
import type { Metadata } from 'next';
import { getShootingLog } from '../lib/queries/getMatchLog';
import { finishingReport, finishHref, finishImage } from '../lib/finishing';
import { ogAlternates, ogLocale, siteAlternates, type SiteLanguage } from '../lib/siteLanguages';
import { copy, describe, subject } from './labels';

export type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export const readReport = cache(async (search: Props['searchParams']) => {
  const [rows, query] = await Promise.all([getShootingLog(), search]);
  if (!rows?.length) return null;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) if (typeof value === 'string') params.set(key, value);
  return finishingReport(rows, params);
});

export async function finishingMetadata({ searchParams }: Props, locale: SiteLanguage): Promise<Metadata> {
  const report = await readReport(searchParams);
  const t = copy[locale];
  const title = 'Lamine Yamal · ' + t.title;
  const description = report?.summary
    ? [subject(report, locale), describe(report.summary, locale), t.sample + ': ' + report.games.length + '/' + report.count, 'FotMob'].join(' · ')
    : t.note;
  const alternates = siteAlternates('/finishing', locale);
  const images = report?.summary ? [{ url: versionedChart(finishImage(locale, report.filters), report),
    alt: title + ' · ' + description, type: 'image/png', width: 1200, height: 630 }] : ['/og-image.jpeg'];
  return {
    title, description, alternates,
    openGraph: { title, description, images, type: 'website', siteName: 'Yamalverse', locale: ogLocale[locale],
      alternateLocale: ogAlternates(locale), url: report ? finishHref(locale, report.filters) : alternates.canonical },
    twitter: { title, description, images, card: 'summary_large_image' },
  };
}
