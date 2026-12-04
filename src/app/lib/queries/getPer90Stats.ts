import supabase from '../supabaseClient';
import type { Per90Stats } from '../../types/stats';

type Per90Filter = {
  season?: string;
  year?: number;
};

export async function getPer90Stats(filter: Per90Filter, competitions: readonly { name: string; label: string }[]) {
  const results = await Promise.all(
    competitions.map(async ({ name, label }): Promise<{ kind: 'error' } | { kind: 'ready'; stats: Per90Stats | null }> => {
      const { data, error } = await supabase.rpc('get_goals_assists_per90', {
        season_input: filter.season ?? null,
        year_input: filter.year ?? null,
        competition_input: name,
      });

      if (error) {
        console.error(`Error fetching per-90 stats for ${name}:`, error);
        return { kind: 'error' };
      }

      const row = data?.[0];
      return { kind: 'ready', stats: row?.appearances > 0 ? { ...row, competition: label } : null };
    })
  );

  return {
    rows: results.flatMap((result) => result.kind === 'ready' && result.stats ? [result.stats] : []),
    unavailable: results.filter((result) => result.kind === 'error').length,
  };
}
