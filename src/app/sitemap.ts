import type { MetadataRoute } from 'next';
import { SITE_ORIGIN } from './lib/siteOrigin';

const paths = [
  '/',
  '/matches',
  '/big-games',
  '/club',
  '/international',
  '/per90',
  '/motm',
  '/dribbles',
  '/opponents',
  '/honours',
  '/records',
  '/progression',
  '/faqs',
  '/support',
  '/feedback',
];

export default function sitemap(): MetadataRoute.Sitemap {
  return paths.map((path) => ({ url: `${SITE_ORIGIN}${path}` }));
}
