import type { MetadataRoute } from 'next';
import { SITE_ORIGIN } from './lib/siteOrigin.ts';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: ['GPTBot', 'Meta-ExternalAgent'], disallow: '/' },
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/*/chart?*format=square', '/opponents/preview?*format=square'],
      },
    ],
    sitemap: `${SITE_ORIGIN}/sitemap.xml`,
  };
}
