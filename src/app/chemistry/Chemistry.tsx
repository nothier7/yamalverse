import type { Metadata } from 'next';
import { chartVersion, versionedChart } from '../lib/chartCache';
import { chemistryArchive } from '../lib/chemistryData';
import { partnerHref, partnerImage, readPartnerSelection } from '../lib/chemistry';
import { languageTag, ogAlternates, ogLocale, siteAlternates, type SiteLanguage } from '../lib/siteLanguages';
import { copy, scope, sources } from './labels';
import Explorer from './Explorer';

export type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function metadataFor({ searchParams }: Props, locale: SiteLanguage): Promise<Metadata> {
  const raw = await searchParams;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === 'string') query.append(key, value);
    else value?.forEach(item => query.append(key, item));
  }
  const report = readPartnerSelection(chemistryArchive, query);
  const t = copy[locale];
  const title = t.title + (report?.filters.partner ? ' · ' + report.selected.name : ' · UEFA & FIFA');
  const alternates = siteAlternates('/chemistry', locale);
  const description = report ? [scope(report, locale), sources(report), t.sort + ': ' + t[report.metric], 'Lamine Yamal × ' + report.selected.name,
    t.total + ': ' + report.selected.total, t.sent + ': ' + report.selected.sent, t.received + ': ' + report.selected.received,
  ].join(' · ') : t.note;
  const images = report
    ? [{ url: versionedChart(partnerImage(locale, report.filters), chemistryArchive), width: 1200, height: 630, alt: description, type: 'image/png' }]
    : ['/og-image.jpeg'];
  return { title, description, alternates, openGraph: {
    title, description, images, url: report ? partnerHref(locale, report.filters) : alternates.canonical,
    siteName: 'Yamalverse', type: 'website', locale: ogLocale[locale], alternateLocale: ogAlternates(locale),
  }, twitter: { title, description, images, card: 'summary_large_image' } };
}

export default async function Chemistry({ locale, searchParams }: Props & { locale: SiteLanguage }) {
  await searchParams;
  return <main lang={languageTag[locale]} className="mx-auto w-full max-w-5xl px-4 pt-6 pb-16 text-white tabular-nums sm:px-6 sm:pt-8">
    <h1 className="mb-4 text-2xl font-semibold tracking-tight sm:text-4xl">{copy[locale].title}</h1>
    <Explorer archive={chemistryArchive} locale={locale} version={chartVersion(chemistryArchive)} />
  </main>;
}
