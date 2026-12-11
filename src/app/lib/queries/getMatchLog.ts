import { competitionKey } from '../competitionKey';
import supabase from '../supabaseClient';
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
const PAGE_SIZE = 500;

export async function getMatchLog(): Promise<MatchLogRow[] | null> {
  const matches: MatchLogRow[] = [];
  for (let start = 0; ; start += PAGE_SIZE) {
    const { data, error } = await supabase.from('yamal_matches')
      .select(FIELDS)
      .order('date')
      .order('id')
      .range(start, start + PAGE_SIZE - 1)
      .returns<MatchLogRow[]>();

    if (error) {
      console.error('Error loading match log:', error.message);
      return null;
    }
    for (const row of data) {
      const competition = row.competition && competitionKey(row.competition);
      matches.push(competition === row.competition ? row : { ...row, competition });
    }
    if (data.length < PAGE_SIZE) return matches;
  }
}
