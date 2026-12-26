import { archiveHealth, ARCHIVE_FIELDS, type ArchiveRow } from './archiveHealth.ts';
import { presentBlocks, presentMatchStats } from './matchConfidence.ts';
import { readMatchAdvancedStats, type MatchAdvancedStats } from './matchAdvancedStats.ts';
import type { MatchDetail } from './queries/getMatchDetail';

const basicFields = [
  'passes_completed', 'passes_attempted', 'touches', 'xg', 'npxg', 'xa', 'ball_recoveries', 'blocks',
] as const satisfies readonly (keyof MatchDetail)[];
export type CoverageRow = ArchiveRow & Pick<MatchDetail, typeof basicFields[number]> & Partial<Omit<MatchAdvancedStats, 'advanced_stats_source_url'>>;
export const COVERAGE_FIELDS = [ARCHIVE_FIELDS, ...basicFields,
  'key_passes,big_chances_created,duels_won,duels_attempted,fouls_drawn,penalties_won,crosses_completed,crosses_attempted'].join(',');

export function archiveCoverage(rows: readonly CoverageRow[]) {
  const { appearances, rated, awards, scoring, dribbling } = archiveHealth(rows);
  const result = { appearances, scoring, dribbling, rated, awards, passing: 0, touches: 0, xg: 0, npxg: 0, xa: 0,
    ballRecoveries: 0, blocks: 0, advanced: 0, keyPasses: 0, bigChances: 0, duels: 0, foulsDrawn: 0, penaltiesWon: 0, crosses: 0 };
  for (const row of rows) {
    const stats = presentMatchStats(row);
    if (row.passes_completed != null && row.passes_attempted != null) result.passing++;
    if (stats.touches != null) result.touches++;
    if (stats.xg != null) result.xg++;
    if (stats.npxg != null) result.npxg++;
    if (stats.xa != null) result.xa++;
    if (row.ball_recoveries != null) result.ballRecoveries++;
    if (presentBlocks(row) != null) result.blocks++;

    const advanced = readMatchAdvancedStats(row, row.advanced_stats_source_url);
    if (advanced.kind !== 'recorded') continue;
    result.advanced++;
    const { key_passes, big_chances_created, duels_won, fouls_drawn, penalties_won, crosses_completed } = advanced.stats;
    if (key_passes !== null) result.keyPasses++;
    if (big_chances_created !== null) result.bigChances++;
    if (duels_won !== null) result.duels++;
    if (fouls_drawn !== null) result.foulsDrawn++;
    if (penalties_won !== null) result.penaltiesWon++;
    if (crosses_completed !== null) result.crosses++;
  }
  return result;
}

export type Coverage = ReturnType<typeof archiveCoverage>;
