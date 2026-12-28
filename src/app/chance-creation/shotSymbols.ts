import type { recipientPitch } from '../lib/recipientPitch';
import type { RecipientShot } from '../lib/recipientShots';

type Outcome = RecipientShot['outcome'];

// Distinct silhouettes keep the legend readable without relying on colour.
export const symbols = {
  goals: { color: '#5eead4', path: 'm-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0m6 0a3 3 0 1 1 6 0a3 3 0 1 1 -6 0' },
  saved: { color: '#7dd3fc', path: 'm-6 0a6 6 0 1 0 12 0a6 6 0 1 0 -12 0' },
  blocked: { color: '#b2b8ff', path: 'm-5 -5h10v10h-10z' },
  woodwork: { color: '#fde68a', path: 'm0 -9 8 9 -8 9 -8 -9z' },
  missed: { color: '#fda4af', path: 'm-7 -4 3 -3 4 4 4 -4 3 3 -4 4 4 4 -3 3 -4 -4 -4 4 -3 -3 4 -4z' },
} satisfies Record<Outcome, { color: string; path: string }>;

export function shotPaths(marks: ReturnType<typeof recipientPitch>['marks']) {
  // A single path per result keeps the full-career map small. Paint goals last.
  const paths = { goals: '', missed: '', saved: '', blocked: '', woodwork: '' };
  for (const { x, y, outcome } of marks) paths[outcome] += 'M' + x + ' ' + y + symbols[outcome].path;
  return paths;
}
