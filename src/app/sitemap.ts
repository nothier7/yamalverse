import type { MetadataRoute } from 'next';
import { RECORDS } from './lib/competitionRecords';
import { STORIES } from './lib/insights';
import { OPPONENT_PROFILES } from './lib/opponents';
import { SITE_ORIGIN } from './lib/siteOrigin';

const paths = [
  '/',
  '/matches',
  '/big-games',
  '/top-right-lamine',
  '/yamal-vs-messi',
  '/competitions',
  ...RECORDS.map(page => '/' + page.slug),
  '/insights',
  ...STORIES.map(story => '/insights/' + story.slug),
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
