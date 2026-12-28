import { cache } from 'react';
import { notFound } from 'next/navigation';
import { isSiteLanguage, siteLanguages } from '../../../../lib/siteLanguages';
import { chanceViews } from '../../../../lib/chanceViews';
import Report, { metadataFor } from '../../../Report';

export const revalidate = 300;
export const dynamicParams = false;

export function generateStaticParams() {
  // Cloudflare already snapshots these views with its own revision checks.
  if (process.env.NEXT_PUBLIC_HOSTING_PLATFORM === 'cloudflare') return [];
  return siteLanguages.flatMap(chanceLanguage => chanceViews.map(chanceTab => ({ chanceLanguage, chanceTab })));
}

type Props = { params: Promise<{ chanceLanguage: string; chanceTab: string }> };

const preset = cache((locale: string, tab: string) => {
  const view = chanceViews.find(value => value === tab);
  if (!isSiteLanguage(locale) || !view) notFound();
  return { locale, searchParams: Promise.resolve({ view }) };
});

export async function generateMetadata({ params }: Props) {
  const { chanceLanguage, chanceTab } = await params;
  const { locale, searchParams } = preset(chanceLanguage, chanceTab);
  return metadataFor(locale, searchParams);
}

export default async function Page({ params }: Props) {
  const { chanceLanguage, chanceTab } = await params;
  return <Report {...preset(chanceLanguage, chanceTab)} />;
}
