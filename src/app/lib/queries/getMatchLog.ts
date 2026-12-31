import type { FotmobFields } from '../expectedStats';
import { COVERAGE_FIELDS, type CoverageRow } from '../archiveCoverage';
import { cache } from 'react';
import { competitionKey } from '../competitionKey';
import { withKeyPasses } from '../keyPasses';
import type { MatchAdvancedStats } from '../matchAdvancedStats';
import type { MatchDetail } from './getMatchDetail';
import supabase from '../supabaseClient';
import { projectLog } from '../projectLog';
import { publicMatches } from './publicMatches';
import { RECENT_MATCH_FIELDS, type RecentMatchRow } from './getRecentMatches';

export type MatchLogRow = RecentMatchRow & {
  type: 'Club' | 'International' | null;
  season: string | null;
  year: number | null;
  round: string | null;
  take_ons_successful: number | null;
  take_ons_attempted: number | null;
};

const FIELDS = `${RECENT_MATCH_FIELDS},type,season,year,round,take_ons_successful,take_ons_attempted`;
const performanceFields = [
  'key_passes', 'big_chances_created', 'duels_won', 'duels_attempted', 'fouls_drawn',
  'crosses_completed', 'crosses_attempted',
] as const satisfies readonly (keyof MatchAdvancedStats)[];
export type PerformanceRow = MatchLogRow & Pick<MatchAdvancedStats, (typeof performanceFields)[number]>;
const shootingFields = [
  'shots_total', 'shots_on_target', 'penalty_goals', 'penalty_attempts', 'xg', 'npxg', 'xa', 'touches',
] as const satisfies readonly (keyof MatchDetail)[];
const expectedFields = ['fotmob_xg', 'fotmob_npxg', 'fotmob_xa', 'expected_source_url'] as const;
export type ShootingRow = FotmobFields & MatchLogRow & Pick<MatchDetail, (typeof shootingFields)[number]>;
const passingFields = [
  'passes_completed', 'passes_attempted', 'progressive_passes', 'progressive_carries',
  'pitchapi_match_id', 'pitchapi_progressive_passes', 'pitchapi_progressive_carries',
] as const satisfies readonly (keyof MatchDetail)[];
export type PassingRow = MatchLogRow & Pick<MatchDetail, (typeof passingFields)[number]>;
export const getPassingLog = cache(() => readLog<PassingRow>([FIELDS, ...passingFields].join(',')));
const defenseFields = ['tackles', 'interceptions', 'blocks', 'ball_recoveries', 'ball_recoveries_source_url'] as const;
export type DefenseRow = MatchLogRow & Pick<MatchDetail, (typeof defenseFields)[number]>;
export const getDefenseLog = cache(() => readLog<DefenseRow>([FIELDS, ...defenseFields].join(',')));
const PAGE_SIZE = 500;

export const getMatchLog = cache(() => readLog<MatchLogRow>(FIELDS));

export const getPerformanceLog = cache(() => readLog<PerformanceRow>([FIELDS, ...performanceFields].join(','), withKeyPasses));
export const getShootingLog = cache(() => readLog<ShootingRow>([FIELDS, ...shootingFields, ...expectedFields].join(',')));

export type DashboardRow = CoverageRow & PassingRow & DefenseRow & ShootingRow;
const dashboardFields = new Set([FIELDS, COVERAGE_FIELDS].flatMap(value => value.split(/,\s*/))
  .concat([...passingFields, ...defenseFields, ...shootingFields, ...expectedFields]));
export const getCoverageLog = cache(() => readLog<DashboardRow>([...dashboardFields].join(','), withKeyPasses));

async function readLog<Row extends MatchLogRow>(fields: string, review?: (row: Row) => Row): Promise<Row[] | null> {
  const normalize = (row: Row) => {
    const competition = row.competition && competitionKey(row.competition);
    const match = competition === row.competition ? row : { ...row, competition };
    return review ? review(match) : match;
  };
  const snapshot = await publicMatches();
  const projected = snapshot && projectLog<Row>(snapshot, fields);
  if (projected) return projected.map(normalize);

  const matches: Row[] = [];
  for (let start = 0; ; start += PAGE_SIZE) {
    const { data, error } = await supabase.from('yamal_matches')
      .select(fields)
      .order('date')
      .order('id')
      .range(start, start + PAGE_SIZE - 1)
      .returns<Row[]>();

    if (error) {
      console.error('Error loading match log:', error.message);
      return null;
    }
    for (const row of data) matches.push(normalize(row));
    if (data.length < PAGE_SIZE) return matches;
  }
}
