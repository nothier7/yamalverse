import type { FotmobFields } from '../expectedStats';
import { presentBlocks } from '../matchConfidence';
import { buildingMatches } from '../matchStatic';
import { withKeyPasses } from '../keyPasses';
import { cache } from 'react';
import type { MatchAdvancedStats } from '../matchAdvancedStats';
import supabase from '../supabaseClient';
import { publicMatches } from './publicMatches';
import type { MatchLogRow } from './getMatchLog';
import type { RecentMatchRow } from './getRecentMatches';

type MatchCountField = 'blocks' | 'interceptions' | 'npxg' | 'pass_completion_pct' | 'passes_attempted'
  | 'passes_completed' | 'penalty_attempts' | 'penalty_goals' | 'progressive_carries'
  | 'progressive_passes' | 'shots_on_target' | 'shots_total' | 'tackles'
  | 'take_ons_attempted' | 'take_ons_successful' | 'touches' | 'xa' | 'xg';

export type MatchDetail = RecentMatchRow & FotmobFields
  & { pitchapi_match_id: string | null; pitchapi_progressive_passes: number | null; pitchapi_progressive_carries: number | null }
  & Pick<MatchLogRow, 'type' | 'season' | 'year'>
  & Record<MatchCountField, number | null>
  & Partial<Omit<MatchAdvancedStats, 'advanced_stats_source_url'>>
  & { ball_recoveries?: number | null; ball_recoveries_source_url?: string | null }
  & { advanced_stats_source_url?: string | null }
  & { round: string | null; position: string | null; motm: boolean | null; start: boolean | null };

type DetailResult = { kind: 'match'; match: MatchDetail } | { kind: 'missing' } | { kind: 'unavailable' };

export const getPageMatch = cache(async (id: number): Promise<DetailResult> => {
  const result = await getMatchDetail(id);
  // A transient error must not replace a good ISR entry with a 200 error page.
  if (result.kind === 'unavailable' && process.env.NODE_ENV === 'production') {
    throw new Error('Could not refresh match: ' + id);
  }
  return result;
});

export const getMatchDetail = cache(async (id: number): Promise<DetailResult> => {
  const snapshot = await publicMatches();
  const row = snapshot?.find(match => match.id === id);
  if (row) return { kind: 'match', match: { ...withKeyPasses(row), blocks: presentBlocks(row) } };
  if (snapshot && buildingMatches()) {
    throw new Error('Missing prebuilt match: ' + id);
  }
  const { data, error } = await supabase.from('yamal_matches')
    .select<'*', MatchDetail>('*')
    .eq('id', id)
    .maybeSingle();
  if (error) {
    console.error('Error loading match details:', error.message);
    return { kind: 'unavailable' };
  }
  return data ? { kind: 'match', match: { ...withKeyPasses(data), blocks: presentBlocks(data) } } : { kind: 'missing' };
});
