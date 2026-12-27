import updates from '../../../scripts/backfills/post-match.json' with { type: 'json' };
import type sheets from '../../../scripts/backfills/team-sheets-2026-autumn.json';
import type scores from '../../../scripts/backfills/score-sequences.json';
import type stints from '../../../scripts/backfills/espn-substitutions.json';
import type assists from '../../../scripts/backfills/assist-recipients.json';
import type attempts from '../../../scripts/backfills/fotmob-shot-events.json';
import type details from '../../../scripts/backfills/fotmob-shot-detail.json';

// Validated before publication by scripts/refresh-post-match.mjs. Keep historical snapshots immutable.
type Appearance = {
  sheet: typeof sheets[number];
  sequence: typeof scores.reports[number];
  substitution: typeof stints.reports[number] & { nominalMinutes?: number };
  recipients: typeof assists.reports[number];
  shots: Omit<typeof attempts.reports[number], 'shots' | 'chances_created'> & {
    shots: NonNullable<typeof attempts.reports[number]['shots']>[number][];
    chances_created: number | null;
  };
  detail: Omit<typeof details.reports[number], 'keepers'> & { keepers: Partial<Record<string, string>> };
};
const appearances: readonly Appearance[] = updates.appearances;
export const postMatch = {
  sheet: appearances.map(a => a.sheet),
  sequence: appearances.map(a => a.sequence),
  substitution: appearances.map(a => a.substitution),
  recipients: appearances.map(a => a.recipients),
  shots: appearances.map(a => a.shots),
  detail: appearances.map(a => a.detail),
};
