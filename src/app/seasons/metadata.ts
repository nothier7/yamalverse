import type { Metadata } from 'next';

export function seasonMetadata({ title, description, url }: {
  title: string;
  description: string;
  url: string;
}): Metadata {
  const images = ['/og-image.jpeg'];
  return {
    title, description, alternates: { canonical: url },
    openGraph: { title, description, url, images },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}
