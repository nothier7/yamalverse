import reports from '../../../scripts/backfills/uefa-match-stats.json' with { type: 'json' };
import type { MatchLogRow } from './queries/getMatchLog';

export type UefaReport = (typeof reports)[number];
type Fixture = Pick<MatchLogRow, 'id' | 'date' | 'team' | 'opponent' | 'competition' | 'result_score'>;

const byId = new Map(reports.map(report => [report.id, report]));

export function uefaReport(match: Fixture): UefaReport | null {
  const row = byId.get(match.id);
  return row && row.date === match.date && row.team === match.team && row.opponent === match.opponent
    && row.competition === match.competition && row.score === match.result_score?.replace('–', '-') ? row : null;
}
