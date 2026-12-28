import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { FotmobFields } from '../expectedStats';
import { readBuildMatches } from '../matchStatic';
import { presentBlocks } from '../matchConfidence';
import { withKeyPasses } from '../keyPasses';
import { cache } from 'react';
import type { MatchAdvancedStats } from '../matchAdvancedStats';
import supabase from '../supabaseClient';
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

let buildRows: Promise<Map<number, MatchDetail>> | undefined;

// Only build workers may read the prebuild snapshot. ISR, Studio, and live
// images must use today's database, independent of the local build cache.
export const getPageMatch = cache(async (id: number): Promise<DetailResult> => {
  const manifest = process.env.YV_CARD_ARCHIVE;
  if (process.env.NEXT_PHASE === 'phase-production-build' && manifest && manifest !== '{}') {
    buildRows ??= readFile(join(/* turbopackIgnore: true */ process.cwd(), '.next/cache/match-details.json'), 'utf8')
      .then(raw => readBuildMatches(raw, manifest));
    const row = (await buildRows).get(id);
    if (!row) throw new Error('Missing prebuilt match: ' + id);
    return { kind: 'match', match: { ...row, blocks: presentBlocks(row) } };
  }
  const result = await getMatchDetail(id);
  // A transient error must not replace a good ISR entry with a 200 error page.
  if (result.kind === 'unavailable' && process.env.NODE_ENV === 'production') {
    throw new Error('Could not refresh match: ' + id);
  }
  return result;
});

export const getMatchDetail = cache(async (id: number): Promise<DetailResult> => {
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
