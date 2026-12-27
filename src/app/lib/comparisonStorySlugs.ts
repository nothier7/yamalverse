export const storySlugs = [
  'age-18', 'age-19', 'first-50-games', 'first-100-games', 'first-150-games', 'first-200-games', '50-goal-contributions', '100-goal-contributions',
] as const;

export type StorySlug = typeof storySlugs[number];

export function storySlug(value: string) {
  return storySlugs.find(slug => slug === value);
}
