import { cache } from 'react';
import { versionedChart } from '../lib/chartCache';
import type { Metadata } from 'next';
import { getMatchLog } from '../lib/queries/getMatchLog';
import { pitchGames } from '../lib/pitchMapsData';
import { pitchHref, pitchImage, pitchReport } from '../lib/pitchMaps';
import { ogAlternates, ogLocale, siteAlternates, type SiteLanguage } from '../lib/siteLanguages';
import { caption, labels } from './labels';

export type PitchProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export const readGames = cache(async () => {
  const matches = await getMatchLog();
  return matches && pitchGames(matches);
});

export async function pitchMetadata({ searchParams }: PitchProps, locale: SiteLanguage): Promise<Metadata> {
  const [games, raw] = await Promise.all([readGames(), searchParams]);
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === 'string') query.set(key, value);
    else value?.forEach(item => query.append(key, item));
  }
  const report = games && pitchReport(games, query);
  const t = labels[locale];
  const title = t.page + ' · ' + t[report?.filters.metric ?? 'recoveries'];
  const description = report ? caption(report, locale) : t.note;
  const alternates = siteAlternates('/pitch-maps', locale);
  const images = report && games
    ? [{ url: versionedChart(pitchImage(locale, report.filters), games), alt: description, width: 1200, height: 630, type: 'image/png' }]
    : ['/og-image.jpeg'];
  return { title, description, alternates, openGraph: {
    title, description, images, type: 'website', siteName: 'Yamalverse', locale: ogLocale[locale],
    alternateLocale: ogAlternates(locale), url: report ? pitchHref(locale, report.filters) : alternates.canonical,
  }, twitter: { title, description, images, card: 'summary_large_image' } };
}
