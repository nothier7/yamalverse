import type { MatchDetail } from './queries/getMatchDetail';

type ReviewedStats = Pick<MatchDetail, 'touches' | 'xg' | 'npxg' | 'xa'>;
type Fixture = Pick<MatchDetail, 'id'>;

// Frozen field-level findings in docs/zero-review-2026-12-25.md. Only hide the
// original zeroes. Remove an ID from its set if a source confirms a genuine zero.
const missingTouches = new Set([133, 134, 148, 149, 158, 159, 161, 172, 173, 185]);
const uncertainXg = new Set([
  133, 134, 135, 144, 147, 148, 158, 159, 161, 164, 168, 169, 176, 184, 187, 197,
  198, 205, 206, 217, 218, 219, 224, 225, 229, 234, 235, 238, 245, 253, 254, 258,
  259, 276, 279, 281, 286,
]);
const uncertainXa = new Set([173, 185, 198, 219, 229, 238, 245, 258, 259, 276]);

export function presentTouches({ id, touches }: Fixture & Pick<ReviewedStats, 'touches'>) {
  return touches === 0 && missingTouches.has(id) ? null : touches;
}

export function presentMatchStats(row: Fixture & ReviewedStats): ReviewedStats {
  const reviewedXg = uncertainXg.has(row.id);
  return {
    touches: presentTouches(row),
    xg: row.xg === 0 && reviewedXg ? null : row.xg,
    npxg: row.npxg === 0 && reviewedXg ? null : row.npxg,
    xa: row.xa === 0 && uncertainXa.has(row.id) ? null : row.xa,
  };
}
