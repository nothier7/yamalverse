import type { Metadata } from 'next';
import { rankingSnapshots } from '../big-games/rankingSnapshots';
import { getPerformanceLog } from '../lib/queries/getMatchLog';
import { chartHref, playHref, playmakingReport } from '../lib/playmaking';
import { localeAlternates, type Locale } from '../lib/locale';
import { chartAlt } from './labels';

export type PlayProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function readReport(search: PlayProps['searchParams']) {
  const [rows, query] = await Promise.all([getPerformanceLog(), search]);
  if (!rows) return null;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) if (typeof value === 'string') params.set(key, value);
  return playmakingReport(rows, params, rankingSnapshots);
}

export async function playMetadata({ searchParams }: PlayProps, locale: Locale): Promise<Metadata> {
  const report = await readReport(searchParams);
  const es = locale === 'es';
  const title = es ? 'Lamine Yamal: pases clave, asistencias y ocasiones creadas'
    : 'Lamine Yamal Key Passes, Assists & Chances Created';
  const description = es
    ? 'Consulta los pases clave, las grandes ocasiones creadas, los centros y las asistencias de Lamine Yamal por temporada del Barcelona y por año con España.'
    : 'Explore Lamine Yamal’s key passes, big chances created, crosses and assists for Barcelona and Spain. Compare seasons, top opponents and per-90 rates.';
  const alternates = localeAlternates('/playmaking', locale);
  const summary = report ? chartAlt(report, locale) : description;
  const images = report ? [{ url: chartHref(locale, report.filters), width: 1200, height: 630, alt: summary, type: 'image/png' }]
    : ['/og-image.jpeg'];
  return {
    title, description, alternates,
    openGraph: {
      type: 'website', locale: es ? 'es_ES' : 'en_US', alternateLocale: es ? 'en_US' : 'es_ES', siteName: 'Yamalverse',
      url: report ? playHref(locale, report.filters) : alternates.canonical,
      title, description: summary, images,
    },
    twitter: { card: 'summary_large_image', title, description: summary, images },
  };
}
