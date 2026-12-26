import batch1 from '../../../scripts/backfills/sofascore-ratings-001.json';
import batch2 from '../../../scripts/backfills/sofascore-ratings-002.json';
import batch3 from '../../../scripts/backfills/sofascore-ratings-003.json';
import batch4 from '../../../scripts/backfills/sofascore-ratings-004.json';
import batch5 from '../../../scripts/backfills/sofascore-ratings-005.json';
import batch6 from '../../../scripts/backfills/sofascore-ratings-006.json';
import batch7 from '../../../scripts/backfills/sofascore-ratings-007.json';
import batch8 from '../../../scripts/backfills/sofascore-ratings-008.json';
import batch9 from '../../../scripts/backfills/sofascore-ratings-009.json';
import batch10 from '../../../scripts/backfills/sofascore-ratings-010.json';
import batch11 from '../../../scripts/backfills/sofascore-ratings-011.json';
import batch12 from '../../../scripts/backfills/sofascore-ratings-012.json';
import batch13 from '../../../scripts/backfills/sofascore-ratings-013.json';
import batch14 from '../../../scripts/backfills/sofascore-ratings-014.json';
import batch15 from '../../../scripts/backfills/sofascore-ratings-015.json';
import batch16 from '../../../scripts/backfills/sofascore-ratings-016.json';
import batch17 from '../../../scripts/backfills/sofascore-ratings-017.json';
import type { MatchDetail } from './queries/getMatchDetail';
import { ratingSource } from './ratingSource.mjs';

const evidence = [
  batch1, batch2, batch3, batch4, batch5, batch6, batch7, batch8, batch9, batch10, batch11, batch12, batch13, batch14,
  batch15, batch16, batch17,
].flat();

export function ratingEvidence(match: MatchDetail) {
  const verified = evidence.find(row => row.id === match.id && row.date === match.date &&
    row.team === match.team && row.opponent === match.opponent && row.competition === match.competition &&
    row.score === match.result_score?.replace('–', '-') && row.rating === Number(match.rating));
  if (!verified) return null;
  return ratingSource(verified.source, 'provider' in verified ? String(verified.provider) : undefined);
}
