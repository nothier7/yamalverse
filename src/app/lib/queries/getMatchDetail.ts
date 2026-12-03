import { cache } from 'react';
import supabase from '../supabaseClient';
import { RECENT_MATCH_FIELDS, type RecentMatchRow } from './getRecentMatches';

const COUNT_FIELDS = [
  'blocks', 'interceptions', 'npxg', 'pass_completion_pct', 'passes_attempted',
  'passes_completed', 'penalty_attempts', 'penalty_goals', 'progressive_carries',
  'progressive_passes', 'shots_on_target', 'shots_total', 'tackles',
  'take_ons_attempted', 'take_ons_successful', 'touches', 'xa', 'xg',
] as const;

export type MatchDetail = RecentMatchRow
  & Record<(typeof COUNT_FIELDS)[number], number | null>
  & { round: string | null; position: string | null; motm: boolean | null; start: boolean | null };

type DetailResult = { kind: 'match'; match: MatchDetail } | { kind: 'missing' } | { kind: 'unavailable' };
const FIELDS = [RECENT_MATCH_FIELDS, 'round', 'position', 'motm', 'start', ...COUNT_FIELDS].join(',');

export const getMatchDetail = cache(async (id: number): Promise<DetailResult> => {
  const { data, error } = await supabase.from('yamal_matches')
    .select(FIELDS)
    .eq('id', id)
    .maybeSingle()
    .returns<MatchDetail>();
  if (error) {
    console.error('Error loading match details:', error.message);
    return { kind: 'unavailable' };
  }
  return data ? { kind: 'match', match: data } : { kind: 'missing' };
});
