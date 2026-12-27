import { versionedChart } from '../lib/chartCache';
import type { Metadata } from 'next';
import { rankingSnapshots } from '../big-games/rankingSnapshots';
import { getPerformanceLog } from '../lib/queries/getMatchLog';
import { chartHref, playHref, playmakingReport } from '../lib/playmaking';
import { ogAlternates, ogLocale, siteAlternates, type SiteLanguage } from '../lib/siteLanguages';
import { chartAlt, labels } from './labels';

export type PlayProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function readReport(search: PlayProps['searchParams']) {
  const [rows, query] = await Promise.all([getPerformanceLog(), search]);
  if (!rows) return null;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) if (typeof value === 'string') params.set(key, value);
  return playmakingReport(rows, params, rankingSnapshots);
}

export async function playMetadata({ searchParams }: PlayProps, locale: SiteLanguage): Promise<Metadata> {
  const report = await readReport(searchParams);
  const { title, description } = labels[locale];
  const alternates = siteAlternates('/playmaking', locale);
  const summary = report ? chartAlt(report, locale) : description;
  const images = report ? [{ url: versionedChart(chartHref(locale, report.filters), report), width: 1200, height: 630, alt: summary, type: 'image/png' }]
    : ['/og-image.jpeg'];
  return {
    title, description, alternates,
    openGraph: {
      type: 'website', locale: ogLocale[locale], alternateLocale: ogAlternates(locale), siteName: 'Yamalverse',
      url: report ? playHref(locale, report.filters) : alternates.canonical,
      title, description: summary, images,
    },
    twitter: { card: 'summary_large_image', title, description: summary, images },
  };
}
