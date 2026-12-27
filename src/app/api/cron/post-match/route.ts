import supabase from '../../../lib/supabaseClient';

// This endpoint cannot import or update matches. The reconciler needs no DB credentials.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== 'Bearer ' + secret) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { data, error, count } = await supabase.from('yamal_matches')
    .select('id,date,team,opponent,competition,location,result_score,start,goals,assists,shots_total,expected_source_url,ball_recoveries_source_url', { count: 'exact' })
    .order('date').order('id');
  if (error || !data?.length || count !== data.length) {
    return Response.json({ error: 'Incomplete archive' }, { status: 503 });
  }
  return Response.json(data, { headers: { 'Cache-Control': 'private, no-store' } });
}
