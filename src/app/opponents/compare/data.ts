import type { Metadata } from 'next';
import { localeAlternates, type Locale } from '../../lib/locale';
import { compareOpponents, compareQuery, comparisonPath, comparisonImage } from '../../lib/opponentCompare';
import { getRecordArchive } from '../../lib/queries/getRecords';
import { comparisonText } from './presentation';

export type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function readComparison(searchParams: Props['searchParams']) {
  const [rows, query] = await Promise.all([getRecordArchive(), searchParams]);
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) if (typeof value === 'string') params.set(key, value);
  return compareOpponents(rows, params);
}

export async function comparisonMetadata({ searchParams }: Props, locale: Locale): Promise<Metadata> {
  const report = await readComparison(searchParams);
  const alternates = localeAlternates(comparisonPath, locale);
  const es = locale === 'es';
  if (!report) return { title: es ? 'Comparar rivales' : 'Compare opponents', alternates, robots: { index: false } };
  const { names, summary, scope } = comparisonText(report, locale);
  const title = (es ? 'Lamine Yamal ante ' : 'Lamine Yamal vs ') + names.join(es ? ' y ' : ' & ') +
    (es ? ': goles y asistencias' : ': Goals & Assists');
  const description = 'Lamine Yamal · ' + scope + '. ' + summary;
  const url = alternates.canonical + '?' + compareQuery(report.filters);
  const images = [{ url: comparisonImage(report.filters, locale), width: 1200, height: 630, type: 'image/png', alt: description }];
  return {
    title, description, alternates,
    openGraph: { title, description, images, url, type: 'website', locale: es ? 'es_ES' : 'en_US', alternateLocale: es ? 'en_US' : 'es_ES' },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}
