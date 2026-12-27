import type { MetadataRoute } from 'next';
import { RECORDS } from './lib/competitionRecords';
import { STORIES } from './lib/insights';
import { archivePaths } from './lib/matchArchiveContext';
import { OPPONENT_PROFILES } from './lib/opponents';
import { getMatchLog } from './lib/queries/getMatchLog';
import { SITE_ORIGIN } from './lib/siteOrigin';
import { extraLanguages, extraPath } from './lib/extraRoutes';
import { spanishPath } from './lib/locale';

export const revalidate = 300;

const paths = [
  '/',
  '/matches',
  '/calendar',
  '/stat-cards',
  '/chart-builder',
  '/young-stars',
  '/young-stars/club',
  '/seasons',
  '/big-games',
  '/playmaking',
  '/passing',
  '/defense',
  '/shooting',
  '/shooting/xg-xa',
  '/fouls-drawn',
  '/top-right-lamine',
  '/yamal-vs-messi',
  '/yamal-vs-ronaldo',
  '/yamal-vs-messi-vs-ronaldo',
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
  '/coverage',
  '/support',
  '/feedback',
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const matches = await getMatchLog();
  // Preserve the last good sitemap on a failed refresh.
  if (!matches?.length) throw new Error('Cannot generate sitemap without the match archive');
  return [...paths, ...archivePaths(matches)].flatMap((path) => {
    const spanish = spanishPath(path);
    const urls = [path, spanish, ...extraLanguages.map(lang => extraPath(path, lang))];
    return urls.filter(Boolean).map(url => ({ url: SITE_ORIGIN + url }));
  });
}
