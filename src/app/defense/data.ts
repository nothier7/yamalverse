import { versionedChart } from '../lib/chartCache';
import type { Metadata } from 'next';
import { ogAlternates, ogLocale, siteAlternates, type SiteLanguage } from '../lib/siteLanguages';
import { getDefenseLog } from '../lib/queries/getMatchLog';
import { defenseImage, defenseHref, defenseReport } from '../lib/defense';
import { labels, context, format } from './labels';

export type DefenseProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function readDefense(search: DefenseProps['searchParams']) {
  const [rows, query] = await Promise.all([getDefenseLog(), search]);
  if (!rows?.length) return null;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) if (typeof v === 'string') params.set(k, v);
  return defenseReport(rows, params);
}

export async function defenseMetadata({ searchParams }: DefenseProps, locale: SiteLanguage): Promise<Metadata> {
  const report = await readDefense(searchParams);
  const t = labels[locale];
  const title = 'Lamine Yamal: ' + t.title;
  const description = t.description;
  const alternates = siteAlternates('/defense', locale);
  const mode = report?.filters.mode ?? 'total';
  const summary = report ? [context(report, locale), t[report.filters.stat] + ': ' + format(report.summary[mode], locale, mode),
    mode === 'total' ? t.totals : t.per90, t.coverage + ': ' + report.summary.games + '/' + report.appearances].join(' · ') : description;
  const images = report
    ? [{ url: versionedChart(defenseImage(locale, report.filters), report), alt: summary, type: 'image/png', width: 1200, height: 630 }]
    : ['/og-image.jpeg'];
  return {
    title, description, alternates,
    openGraph: { type: 'website', locale: ogLocale[locale], alternateLocale: ogAlternates(locale),
      siteName: 'Yamalverse', url: report ? defenseHref(locale, report.filters) : alternates.canonical,
      title, description: summary, images },
    twitter: { card: 'summary_large_image', title, description: summary, images },
  };
}
