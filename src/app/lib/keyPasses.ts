import shots from '../../../scripts/backfills/espn-shot-recipients.json' with { type: 'json' };
import { chanceGame, type ChanceFixture } from './chanceCreationArchive.ts';

const logged = new Map(shots.reports.map(row => [row.id, row.logged]));

// Providers disagree on whether key passes include assists. Only publish a
// total when the named attempts reconcile with the independent chance total
// (scripts/espn-shot-recipients.test.mjs). Never infer a missing shot or
// change a goal credit. Keep raw archive bytes for freshness checks.
export function withKeyPasses<T extends ChanceFixture & { key_passes?: number | null }>(row: T): T {
  if (row.key_passes == null) return row;
  const game = chanceGame(row);
  const count = game && !game.gap ? game.events.length - game.assists : null;
  if (row.key_passes === count) return row;
  return { ...row, key_passes: row.key_passes === logged.get(row.id) ? count : null };
}
