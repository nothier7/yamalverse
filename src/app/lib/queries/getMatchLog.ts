import type { ProgressionMatch } from '../progression';
import supabase from '../supabaseClient';

export type MatchLogRow = ProgressionMatch & { type: 'Club' | 'International' | null };

const FIELDS = 'id,date,season,year,team,type,opponent,competition,result_score,minutes,goals,assists,take_ons_successful,rating';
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
    matches.push(...data);
    if (data.length < PAGE_SIZE) return matches;
  }
}
