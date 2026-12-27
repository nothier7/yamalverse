import { versionedChart } from '../../lib/chartCache';
import type { Metadata } from 'next';
import { cache } from 'react';
import { getMatchLog } from '../../lib/queries/getMatchLog';
import { keeperReport, keeperHref, keeperImage, keeperPath } from '../../lib/goalkeepers';
import { siteAlternates, ogAlternates, ogLocale, type SiteLanguage } from '../../lib/siteLanguages';
import { description, names } from './labels';

export type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const load = cache(getMatchLog);

export async function readReport(searchParams: Props['searchParams']) {
  const [rows, query] = await Promise.all([load(), searchParams]);
  if (!rows?.length) return null;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) if (typeof value === 'string') params.set(key, value);
  return keeperReport(rows, params);
}

export async function metadataFor({ searchParams }: Props, locale: SiteLanguage): Promise<Metadata> {
  const report = await readReport(searchParams);
  const t = names[locale];
  const title = 'Lamine Yamal · ' + (report?.selected ? 'vs ' + report.selected.name : t.title);
  const summary = report ? description(report, locale) : t.note;
  const alternates = siteAlternates(keeperPath, locale);
  const images = report?.summary.total
    ? [{ url: versionedChart(keeperImage(locale, report.filters), report), alt: summary, width: 1200, height: 630, type: 'image/png' }]
    : ['/og-image.jpeg'];
  return { title, description: summary, alternates, openGraph: {
    title, description: summary, images, type: 'website', siteName: 'Yamalverse', locale: ogLocale[locale],
    alternateLocale: ogAlternates(locale), url: report ? keeperHref(locale, report.filters) : alternates.canonical,
  }, twitter: { title, description: summary, images, card: 'summary_large_image' } };
}
