import type { Metadata } from 'next';
import { localeAlternates, type Locale } from '../lib/locale';
import { getShootingLog } from '../lib/queries/getMatchLog';
import { chartHref, shootingHref, shootingReport } from '../lib/shooting';
import { caption } from './labels';

export type ShootingProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function readShooting(search: ShootingProps['searchParams']) {
  const [rows, query] = await Promise.all([getShootingLog(), search]);
  if (!rows?.length) return null;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) if (typeof v === 'string') params.set(k, v);
  return shootingReport(rows, params);
}

export async function shootingMetadata({ searchParams }: ShootingProps, locale: Locale): Promise<Metadata> {
  const report = await readShooting(searchParams);
  const es = locale === 'es';
  const title = es ? 'Lamine Yamal: remates, goles y goles esperados (xG)'
    : 'Lamine Yamal Shooting Stats: Goals, Conversion & xG';
  const description = es
    ? 'Compara los remates a puerta, la conversión y los goles sin penalti de Lamine Yamal por temporada y competición con el Barcelona y España.'
    : 'Compare Lamine Yamal’s shots on target, conversion, non-penalty goals and expected goals for Barcelona and Spain by season and competition.';
  const alternates = localeAlternates('/shooting', locale);
  const summary = report ? caption(report, locale) : description;
  const images = report
    ? [{ url: chartHref(locale, report.filters), alt: summary, type: 'image/png', width: 1200, height: 630 }]
    : ['/og-image.jpeg'];
  return {
    title, description, alternates,
    openGraph: { type: 'website', locale: es ? 'es_ES' : 'en_US', alternateLocale: es ? 'en_US' : 'es_ES',
      siteName: 'Yamalverse', url: report ? shootingHref(locale, report.filters) : alternates.canonical,
      title, description: summary, images },
    twitter: { card: 'summary_large_image', title, description: summary, images },
  };
}
