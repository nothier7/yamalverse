import { versionedChart } from '../lib/chartCache';
import type { Metadata } from 'next';
import { cache } from 'react';
import { getCoverageLog } from '../lib/queries/getMatchLog';
import { threatGames, threatReport, threatImage, threatHref } from '../lib/attackingThreat';
import { ogAlternates, ogLocale, siteAlternates, type SiteLanguage } from '../lib/siteLanguages';
import { caption, labels } from './labels';

export type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export const loadGames = cache(async () => {
  const rows = await getCoverageLog();
  return rows && threatGames(rows);
});

export async function readReport(query: Props['searchParams']) {
  const [games, search] = await Promise.all([loadGames(), query]);
  return games && threatReport(games, search);
}

export async function metadataFor({ searchParams }: Props, lang: SiteLanguage): Promise<Metadata> {
  const report = await readReport(searchParams);
  const t = labels[lang];
  const title = 'Lamine Yamal · ' + t.title + ': ' + t[report?.filters.metric ?? 'box'];
  const description = report ? caption(report, lang) : t.note;
  const images = report
    ? [{ url: versionedChart(threatImage(lang, report.filters), report), alt: description, width: 1200, height: 630, type: 'image/png' }]
    : ['/og-image.jpeg'];
  const alternates = siteAlternates('/attacking-threat', lang);
  return { title, description, alternates, openGraph: {
    title, description, images, type: 'website', siteName: 'Yamalverse', locale: ogLocale[lang],
    alternateLocale: ogAlternates(lang), url: report ? threatHref(lang, report.filters) : alternates.canonical,
  }, twitter: { title, description, images, card: 'summary_large_image' } };
}
