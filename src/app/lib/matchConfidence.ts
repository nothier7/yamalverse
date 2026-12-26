import type { MatchDetail } from './queries/getMatchDetail';

type ReviewedStats = Pick<MatchDetail, 'touches' | 'xg' | 'npxg' | 'xa'>;
type Fixture = Pick<MatchDetail, 'id'>;

// Only these archived pass zeros still lack source confirmation. Never mask
// the eight actual zeroes in the earlier FBref logs or a new observed zero.
const uncertainProgressivePasses = new Set([
  279, 280, 281, 282, 283, 284, 285, 286, 287, 288, 289, 290, 291, 292, 293, 294,
  295, 297, 300, 301, 302, 303, 304, 305, 306, 315, 316, 317, 318, 319,
]);

export function archivePasses(row: Fixture & Pick<MatchDetail, 'progressive_passes'>) {
  return row.progressive_passes === 0 && uncertainProgressivePasses.has(row.id) ? null : row.progressive_passes;
}

// The old archive used zeros when FBref's total blocks field was blank.
// Shot blocks alone don't include blocked passes. See docs/backfills/defense-audit.md.
const unverifiedBlocks = new Set([
  133, 134, 148, 149, 158, 159, 161, 172, 173, 185, 197, 198, 206, 217, 218,
  219, 225, 229, 234, 235, 238, 245, 253, 254, 258, 259, 276, 279, 280, 281,
  282, 283, 284, 285, 286, 287, 288, 289, 290, 291, 292, 293, 294, 295, 297,
  298, 300, 301, 302, 303, 304, 305, 306, 307, 308, 309, 310, 311, 312, 313,
  314, 315, 316, 317, 318, 319, 323, 324, 325, 326, 327, 328, 329, 330, 331,
  332, 333, 334, 335, 336, 337, 320, 338, 321, 322,
]);

export function presentBlocks({ id, blocks }: Fixture & Pick<MatchDetail, 'blocks'>) {
  return blocks === 0 && unverifiedBlocks.has(id) ? null : blocks;
}

// Frozen field-level findings in docs/zero-review-2026-12-25.md. Only hide the
// original zeroes. Remove an ID from its set if a source confirms a genuine zero.
const missingTouches = new Set([133, 134, 148, 149, 158, 159, 161, 172, 173, 185]);
const uncertainXg = new Set([
  133, 134, 135, 144, 147, 148, 158, 159, 161, 164, 168, 169, 172, 173, 176, 184, 185, 187, 197,
  198, 205, 206, 217, 218, 219, 224, 225, 229, 234, 235, 238, 245, 253, 254, 258,
  259, 276, 279, 281, 286,
]);
const uncertainXa = new Set([173, 185, 198, 219, 229, 238, 245, 258, 259, 276]);
// These penalty appearances repeated total xG in the archive's npxG field.
// A corrected independent value should appear without a code change.
const repeatedPenaltyXg = new Set([263, 273, 289, 294, 297, 306]);

export function presentTouches({ id, touches }: Fixture & Pick<ReviewedStats, 'touches'>) {
  return touches === 0 && missingTouches.has(id) ? null : touches;
}

export function presentMatchStats(row: Fixture & ReviewedStats): ReviewedStats {
  const reviewedXg = uncertainXg.has(row.id);
  return {
    touches: presentTouches(row),
    xg: row.xg === 0 && reviewedXg ? null : row.xg,
    npxg: (row.npxg === 0 && reviewedXg) || (row.npxg === row.xg && repeatedPenaltyXg.has(row.id)) ? null : row.npxg,
    xa: row.xa === 0 && uncertainXa.has(row.id) ? null : row.xa,
  };
}
