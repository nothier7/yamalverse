import type { Metadata } from 'next';
import { localeAlternates } from '../lib/locale';

export function seasonMetadata({ title, description, url }: {
  title: string;
  description: string;
  url: string;
}): Metadata {
  const images = ['/og-image.jpeg'];
  return {
    title, description, alternates: localeAlternates(url, 'en'),
    openGraph: { title, description, url, images },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}
