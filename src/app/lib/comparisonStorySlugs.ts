export const storySlugs = [
  'age-18', 'age-19', 'first-100-games', 'first-150-games', '50-goal-contributions',
] as const;

export type StorySlug = typeof storySlugs[number];

export function storySlug(value: string) {
  return storySlugs.find(slug => slug === value);
}
