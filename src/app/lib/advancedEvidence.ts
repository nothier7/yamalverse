import advanced3 from '../../../scripts/backfills/advanced-003.json';
import advanced4 from '../../../scripts/backfills/advanced-004.json';
import advanced5 from '../../../scripts/backfills/advanced-005.json';
import advanced6 from '../../../scripts/backfills/advanced-006.json';
import advanced7 from '../../../scripts/backfills/advanced-007.json';
import advanced8 from '../../../scripts/backfills/advanced-008.json';
import advanced9 from '../../../scripts/backfills/advanced-009.json';
import advanced10 from '../../../scripts/backfills/advanced-010.json';
import advanced11 from '../../../scripts/backfills/advanced-011.json';
import advanced12 from '../../../scripts/backfills/advanced-012.json';
import advanced13 from '../../../scripts/backfills/advanced-013.json';
import advanced14 from '../../../scripts/backfills/advanced-014.json';
import advanced15 from '../../../scripts/backfills/advanced-015.json';
import advanced16 from '../../../scripts/backfills/advanced-016.json';
import advanced17 from '../../../scripts/backfills/advanced-017.json';
import advanced18 from '../../../scripts/backfills/advanced-018.json';
import advanced19 from '../../../scripts/backfills/advanced-019.json';
import advanced20 from '../../../scripts/backfills/advanced-020.json';
import advanced21 from '../../../scripts/backfills/advanced-021.json';
import advanced22 from '../../../scripts/backfills/advanced-022.json';
import advanced23 from '../../../scripts/backfills/advanced-023.json';
import advanced24 from '../../../scripts/backfills/advanced-024.json';
import advanced25 from '../../../scripts/backfills/advanced-025.json';
import advanced26 from '../../../scripts/backfills/advanced-026.json';
import chanceReports from '../../../scripts/backfills/supplemental-001.json';
import type { MatchDetail } from './queries/getMatchDetail';

const reports = new Map([
  ...advanced3, ...advanced4, ...advanced5, ...advanced6, ...advanced7,
  ...advanced8, ...advanced9, ...advanced10, ...advanced11, ...advanced12,
  ...advanced13, ...advanced14, ...advanced15, ...advanced16, ...advanced17, ...advanced18,
  ...advanced19, ...advanced20, ...advanced21, ...advanced22, ...advanced23, ...advanced24,
  ...advanced25, ...advanced26,
].map(report => [report.id, report]));

const chances = new Map(chanceReports.map(report => [report.id, report]));

export function chanceEvidence(match: MatchDetail) {
  const row = chances.get(match.id);
  if (!row || row.stats.big_chances_created !== match.big_chances_created || row.date !== match.date ||
    row.team !== match.team || row.opponent !== match.opponent || row.competition !== match.competition ||
    row.score !== match.result_score?.replace('–', '-')) return [];
  return row.sources;
}

export function advancedEvidence(match: MatchDetail) {
  const row = reports.get(match.id);
  return row && row.source === match.advanced_stats_source_url ? row : undefined;
}
