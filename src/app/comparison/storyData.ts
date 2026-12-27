import { cache } from 'react';
import { comparisonStory } from '../lib/comparisonStories';
import type { StorySlug } from '../lib/comparisonStorySlugs';
import { getRaceData } from './raceData';

export const getStory = cache(async (slug: StorySlug) => {
  const data = await getRaceData('both');
  if (data?.opponents.rival !== 'both') return null;
  return comparisonStory(slug, { yamal: data.yamal, ...data.opponents.archive });
});
