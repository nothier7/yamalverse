import { birthday, careerTrack, selectionQuery, type Game, type Player } from './careerRace.ts';
import { racePath } from './careerRaceLabels.ts';
import type { SiteLanguage } from './siteLanguages.ts';
import type { StorySlug } from './comparisonStorySlugs.ts';

const cutoffs = {
  'age-18': { mode: 'age', at: birthday(18), previous: birthday(17) },
  'age-19': { mode: 'age', at: birthday(19), previous: birthday(18) },
  'first-50-games': { mode: 'games', at: 50, previous: 25 },
  'first-100-games': { mode: 'games', at: 100, previous: 50 },
  'first-150-games': { mode: 'games', at: 150, previous: 100 },
  'first-200-games': { mode: 'games', at: 200, previous: 150 },
  '100-goal-contributions': { mode: 'threshold', at: 100, previous: 50 },
  '50-goal-contributions': { mode: 'threshold', at: 50, previous: 25 },
} satisfies Record<StorySlug, { mode: 'age' | 'games' | 'threshold'; at: number; previous: number }>;

export function storyPath(slug: StorySlug, locale: SiteLanguage) {
  return racePath('both', locale) + '/' + slug;
}

export function storyChart(slug: StorySlug, locale: SiteLanguage) {
  return storyPath(slug, 'en') + '/chart?locale=' + locale;
}

export function comparisonStory(slug: StorySlug, archive: Record<Player, readonly Game[]>) {
  const { mode, at, previous } = cutoffs[slug];
  function read(player: Player) {
    const points = careerTrack(archive[player], player, mode === 'age' ? 'age' : 'games', 'all');
    // Each player has their own finishing match for a G+A threshold. Never clamp a
    // shorter archive to its last entry and call it a completed milestone.
    if (mode !== 'threshold' && (points.at(-1)?.at ?? 0) < at) return null;
    const through = (limit: number) => mode === 'threshold'
      ? points.find(p => p.ga !== null && p.ga >= limit)
      : points.findLast(p => p.at <= limit);
    const point = through(at);
    if (!point || point.goals === null || point.assists === null || point.ga === null) return null;
    const before = through(previous);
    return {
      player, games: point.games, minutes: point.minutes, age: point.age, last: point.last,
      goals: point.goals, assists: point.assists, ga: point.ga,
      value: mode === 'threshold' ? point.games : point.ga,
      previousGames: before?.games ?? 0, previousGa: before?.ga ?? 0,
      added: point.ga - (before?.ga ?? 0),
    };
  }
  const yamal = read('yamal'), messi = read('messi'), ronaldo = read('ronaldo');
  if (!yamal || !messi || !ronaldo) return null;
  const entries = [yamal, messi, ronaldo];
  const maximum = Math.max(1, ...entries.map(row => row.value));
  const query = selectionQuery({
    team: 'all', stat: 'ga', mode: mode === 'age' ? 'age' : 'games',
    at: mode === 'threshold' ? yamal.games : at,
  });
  return { slug, mode, at, previous, entries, maximum, query };
}

export type ComparisonStory = NonNullable<ReturnType<typeof comparisonStory>>;
