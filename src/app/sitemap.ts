import type { MetadataRoute } from 'next';
import { OPPONENT_PROFILES } from './lib/opponents';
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
  ...OPPONENT_PROFILES.map(({ slug }) => `/opponents/${slug}`),
  '/honours',
  '/records',
  '/progression',
  '/faqs',
  '/methodology',
  '/support',
  '/feedback',
];

export default function sitemap(): MetadataRoute.Sitemap {
  return paths.map((path) => ({ url: `${SITE_ORIGIN}${path}` }));
}
