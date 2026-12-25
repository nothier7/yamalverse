import type { Metadata } from 'next';
import { localeAlternates } from '../lib/locale';

export function spanishMetadata(path: string, title: string, description: string): Metadata {
  const alternates = localeAlternates(path, 'es');
  const images = ['/og-image.jpeg'];
  return {
    title, description, alternates,
    openGraph: {
      type: 'website', locale: 'es_ES', alternateLocale: 'en_US', siteName: 'Yamalverse',
      url: alternates.canonical, title, description, images,
    },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}
