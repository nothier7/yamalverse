import { versionedChart } from '../lib/chartCache';
import type { Metadata } from 'next';
import { cache } from 'react';
import { getMatchLog } from '../lib/queries/getMatchLog';
import { onOffReport, onOffHref, onOffImage } from '../lib/onOff';
import { analysis } from '../lib/reportLinks';
import { siteAlternates, ogAlternates, ogLocale, type SiteLanguage } from '../lib/siteLanguages';
import { line, text } from './labels';

export type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const load = cache(getMatchLog);

export async function readReport(searchParams: Props['searchParams']) {
  const [rows, query] = await Promise.all([load(), searchParams]);
  if (!rows?.length) return null;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) if (typeof value === 'string') params.set(key, value);
  return onOffReport(rows, params);
}

export async function metadataFor({ searchParams }: Props, locale: SiteLanguage): Promise<Metadata> {
  const report = await readReport(searchParams);
  const t = text[locale];
  const title = t.title;
  const summary = report ? line(report, locale) : t.note;
  const alternates = siteAlternates(analysis.onOff.path, locale);
  const images = report?.visible.length
    ? [{ url: versionedChart(onOffImage(locale, report.filters), report), alt: summary, width: 1200, height: 630, type: 'image/png' }]
    : ['/og-image.jpeg'];
  return { title, description: summary, alternates, openGraph: {
    title, description: summary, images, type: 'website', siteName: 'Yamalverse', locale: ogLocale[locale],
    alternateLocale: ogAlternates(locale), url: report ? onOffHref(locale, report.filters) : alternates.canonical,
  }, twitter: { title, description: summary, images, card: 'summary_large_image' } };
}
