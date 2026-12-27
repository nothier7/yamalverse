import { versionedChart } from '../lib/chartCache';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cupGames, movementReport, movementHref, movementImage } from '../lib/movement';
import { ogAlternates, ogLocale, siteAlternates, type SiteLanguage } from '../lib/siteLanguages';
import labels, { context } from './labels';

export type MovementProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function selection(query: MovementProps['searchParams']) {
  const report = movementReport((await query).fixture);
  if (!report) notFound();
  return report;
}

export async function movementMetadata({ searchParams }: MovementProps, locale: SiteLanguage): Promise<Metadata> {
  const data = await selection(searchParams);
  const t = labels[locale];
  const title = 'Lamine Yamal · ' + t.page + ' | ' + t.cup;
  const description = context(data, locale) + ' · ' + t.summary(data) + ' ' + t.detail(data);
  const images = [{ url: versionedChart(movementImage(locale, data.game?.id), cupGames), alt: title + ' · ' + description, width: 1200, height: 630, type: 'image/png' }];
  return {
    title, description, alternates: siteAlternates('/movement', locale),
    openGraph: { title, description, images, type: 'website', siteName: 'Yamalverse', locale: ogLocale[locale],
      alternateLocale: ogAlternates(locale), url: movementHref(locale, data.game?.id) },
    twitter: { title, description, images, card: 'summary_large_image' },
  };
}
