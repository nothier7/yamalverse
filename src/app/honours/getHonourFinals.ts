import supabase from '../lib/supabaseClient';
import type { HonourFinal } from './honoursTimeline';

export async function getHonourFinals(): Promise<HonourFinal[]> {
  const { data, error } = await supabase
    .from('yamal_matches')
    .select('id,team,competition,season,year,result_outcome,round')
    .ilike('round', 'Final')
    .eq('result_outcome', 'W')
    .returns<HonourFinal[]>();
  if (error) {
    console.error('Error loading honour finals:', error.message);
    return [];
  }
  return data;
}
