import { versionedChart } from '../lib/chartCache';
import { cache } from 'react';
import type { Metadata } from 'next';
import { getMatchLog } from '../lib/queries/getMatchLog';
import { ogAlternates, ogLocale, siteAlternates, type SiteLanguage } from '../lib/siteLanguages';
import { speedHref, speedImage, speedReport } from '../lib/speed';
import labels, { caption } from './labels';

export type SpeedProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const readLog = cache(getMatchLog);

export async function readSpeed(search: SpeedProps['searchParams']) {
  const [rows, raw] = await Promise.all([readLog(), search]);
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === 'string') params.set(key, value);
  }
  return rows && speedReport(rows, params);
}

export async function speedMetadata({ searchParams }: SpeedProps, locale: SiteLanguage): Promise<Metadata> {
  const report = await readSpeed(searchParams);
  const t = labels[locale];
  const title = t.page + ' · ' + t.distance + ' & ' + t.sprints;
  const description = report ? caption(report, locale) : t.compare;
  const alternates = siteAlternates('/speed', locale);
  const images = report
    ? [{ url: versionedChart(speedImage(locale, report.filters), report), alt: description, width: 1200, height: 630, type: 'image/png' }]
    : ['/og-image.jpeg'];
  return {
    title, description, alternates,
    openGraph: { title, description, images, type: 'website', siteName: 'Yamalverse',
      locale: ogLocale[locale], alternateLocale: ogAlternates(locale),
      url: report ? speedHref(locale, report.filters) : alternates.canonical },
    twitter: { title, description, images, card: 'summary_large_image' },
  };
}
