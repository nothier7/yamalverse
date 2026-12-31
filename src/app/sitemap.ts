import type { MetadataRoute } from 'next';
import { RECORDS } from './lib/competitionRecords';
import { storySlugs } from './lib/comparisonStorySlugs';
import { keeperProfiles, keeperProfilePath } from './lib/goalkeeperProfiles';
import { STORIES } from './lib/insights';
import { archivePaths } from './lib/matchArchiveContext';
import { OPPONENT_PROFILES } from './lib/opponents';
import { getSchedule } from './lib/queries/getMatchday';
import { fixtureHref } from './lib/kickoff';
import { getMatchLog } from './lib/queries/getMatchLog';
import { SITE_ORIGIN } from './lib/siteOrigin';
import { extraLanguages, extraPath } from './lib/extraRoutes';
import { spanishPath } from './lib/locale';

export const revalidate = 300;

const paths = [
  '/',
  '/matches',
  '/games',
  '/stats',
  '/on-off',
  '/big-games/clutch',
  '/calendar',
  '/matchday',
  '/stat-cards',
  '/studio',
  '/chart-builder',
  '/young-stars',
  '/young-stars/club',
  '/seasons',
  '/big-games',
  '/playmaking',
  '/chance-creation',
  '/passing',
  '/speed',
  '/pitch-maps',
  '/movement',
  '/availability',
  '/chemistry',
  '/teammates',
  '/attacking-threat',
  '/shooting/shot-map',
  '/shooting/goalkeepers',
  ...keeperProfiles.map(profile => keeperProfilePath(profile.slug)),
  '/chemistry/goal-combinations',
  '/shooting/evolution',
  '/passing/line-breaking',
  '/finishing',
  '/defense',
  '/shooting',
  '/shooting/xg-xa',
  '/fouls-drawn',
  '/top-right-lamine',
  '/yamal-vs-messi',
  '/yamal-vs-ronaldo',
  '/yamal-vs-messi-vs-ronaldo',
  ...storySlugs.map(slug => '/yamal-vs-messi-vs-ronaldo/' + slug),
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
  '/opponents/compare',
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
  const [matches, { fixtures, now }] = await Promise.all([getMatchLog(), getSchedule()]);
  // Preserve the last good sitemap on a failed refresh.
  if (!matches?.length) throw new Error('Cannot generate sitemap without the match archive');
  // Avoid speculative fixture dates; completed games belong in the match archive.
  const cutoff = now + 30 * 86_400_000;
  const upcoming = fixtures
    .filter(f => f.timed && Date.parse(f.kickoff) > now && Date.parse(f.kickoff) <= cutoff)
    .map(f => fixtureHref(f.id, 'en'));
  return [...paths, ...new Set(upcoming), ...archivePaths(matches)].flatMap((path) => {
    const spanish = spanishPath(path);
    const urls = [path, spanish, ...extraLanguages.map(lang => extraPath(path, lang))];
    return urls.filter(Boolean).map(url => ({ url: SITE_ORIGIN + url }));
  });
}
