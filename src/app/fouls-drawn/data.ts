import type { Metadata } from 'next';
import { cache } from 'react';
import { localeAlternates, type Locale } from '../lib/locale';
import { pressureChart, pressureHref, pressureReport } from '../lib/pressure';
import { getPerformanceLog } from '../lib/queries/getMatchLog';
import { chartSummary } from './labels';

export type PressureProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export const readPressure = cache(async (query: PressureProps['searchParams']) => {
  const [matches, search] = await Promise.all([getPerformanceLog(), query]);
  if (!matches) return null;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(search)) if (typeof value === 'string') params.set(key, value);
  return pressureReport(matches, params);
});

export async function pressureMetadata({ searchParams }: PressureProps, locale: Locale): Promise<Metadata> {
  const report = await readPressure(searchParams);
  const es = locale === 'es';
  const title = es ? 'Lamine Yamal: faltas recibidas y regates por rival' : 'Lamine Yamal Fouls Drawn & Dribbles by Opponent';
  const description = es
    ? '¿Quién le hace más faltas a Lamine Yamal? Compara sus faltas recibidas, regates y duelos ganados por rival y temporada con el Barcelona y por año con España.'
    : 'Who fouls Lamine Yamal most? Compare his fouls drawn, successful dribbles per 90 and duel success by opponent, Barcelona season and calendar year with Spain.';
  const alternates = localeAlternates('/fouls-drawn', locale);
  const summary = report ? chartSummary(report, locale) : description;
  const images = report ? [{ url: pressureChart(locale, report.filters), width: 1200, height: 630, alt: summary, type: 'image/png' }]
    : ['/og-image.jpeg'];
  return {
    title, description, alternates,
    openGraph: {
      type: 'website', locale: es ? 'es_ES' : 'en_US', alternateLocale: es ? 'en_US' : 'es_ES', siteName: 'Yamalverse',
      url: report ? pressureHref(locale, report.filters) : alternates.canonical,
      title, description: summary, images,
    },
    twitter: { card: 'summary_large_image', title, description: summary, images },
  };
}
