import advanced3 from '../../../scripts/backfills/advanced-003.json';
import advanced4 from '../../../scripts/backfills/advanced-004.json';
import advanced5 from '../../../scripts/backfills/advanced-005.json';
import advanced6 from '../../../scripts/backfills/advanced-006.json';
import advanced7 from '../../../scripts/backfills/advanced-007.json';
import advanced8 from '../../../scripts/backfills/advanced-008.json';
import type { MatchDetail } from './queries/getMatchDetail';

const reports = [...advanced3, ...advanced4, ...advanced5, ...advanced6, ...advanced7, ...advanced8];

export function advancedEvidence(match: MatchDetail) {
  return reports.find(row => row.id === match.id && row.source === match.advanced_stats_source_url);
}
