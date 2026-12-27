import type { Metadata } from 'next';
import type { ExtraLanguage } from '../lib/extraRoutes';
import type { matchSocialImage } from '../lib/matchPreview';
import { ogAlternates, ogLocale, siteAlternates } from '../lib/siteLanguages';

export function localizedMetadata(path: string, lang: ExtraLanguage, title: string, description: string,
  image?: ReturnType<typeof matchSocialImage>): Metadata {
  const alternates = siteAlternates(path, lang);
  const images = image ? [image] : ['/og-image.jpeg'];
  return {
    title, description, alternates,
    openGraph: {
      type: 'website', locale: ogLocale[lang], alternateLocale: ogAlternates(lang),
      siteName: 'Yamalverse', url: alternates.canonical, title, description, images,
    },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}
