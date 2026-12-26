import type { Metadata } from 'next';
import { localeAlternates, type Locale } from '../lib/locale';
import { getPassingLog } from '../lib/queries/getMatchLog';
import { passingImage, passingHref, passingReport } from '../lib/passing';
import { caption } from './labels';

export type PassingProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function readPassing(search: PassingProps['searchParams']) {
  const [rows, query] = await Promise.all([getPassingLog(), search]);
  if (!rows?.length) return null;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) if (typeof v === 'string') params.set(k, v);
  return passingReport(rows, params);
}

export async function passingMetadata({ searchParams }: PassingProps, locale: Locale): Promise<Metadata> {
  const report = await readPassing(searchParams);
  const es = locale === 'es';
  const title = es ? 'Lamine Yamal: pases, precisión y progresión del balón'
    : 'Lamine Yamal Passing Stats: Accuracy, Progressive Passes & Carries';
  const description = es
    ? 'Compara la precisión de pase, los pases progresivos y las conducciones de Lamine Yamal por temporada, competición y partido con el Barcelona y España.'
    : 'Explore Lamine Yamal’s passing accuracy, progressive passes and carries for Barcelona and Spain by season, competition and match.';
  const alternates = localeAlternates('/passing', locale);
  const summary = report ? caption(report, locale) : description;
  const images = report
    ? [{ url: passingImage(locale, report.filters), alt: summary, type: 'image/png', width: 1200, height: 630 }]
    : ['/og-image.jpeg'];
  return {
    title, description, alternates,
    openGraph: { type: 'website', locale: es ? 'es_ES' : 'en_US', alternateLocale: es ? 'en_US' : 'es_ES',
      siteName: 'Yamalverse', url: report ? passingHref(locale, report.filters) : alternates.canonical,
      title, description: summary, images },
    twitter: { card: 'summary_large_image', title, description: summary, images },
  };
}
