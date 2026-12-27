import { createWorkspace } from '../../../lib/studioAccess';
import { studioMember } from '../../../lib/studioBilling';
import { packPath } from '../../../lib/studioDelivery';
import { verifiedDrops } from '../../../lib/studioDrops';
import { createSupabaseServiceClient } from '../../../lib/supabaseServer';
import { readMatches } from '../../../matches/readView';
import { raceData } from '../../../comparison/raceData';

const kits=()=>createSupabaseServiceClient().from('creator_kits');
const workspace=createWorkspace({
  member:studioMember,
  async list(userId) {
    const {data,error}=await kits().select('slot,name,brand,locale').eq('user_id',userId)
      .order('slot').abortSignal(AbortSignal.timeout(6000));
    if (error || !data) throw Error('Kit read failed');
    return data;
  },
  async save(userId,kit) {
    const {error}=await kits().upsert({...kit,user_id:userId,updated_at:new Date().toISOString()},
      {onConflict:'user_id,slot'}).abortSignal(AbortSignal.timeout(6000));
    if (error) throw Error('Kit save failed');
  },
  async remove(userId,slot) {
    const {error}=await kits().delete().eq('user_id',userId).eq('slot',slot).abortSignal(AbortSignal.timeout(6000));
    if (error) throw Error('Kit delete failed');
  },
  async delivery(userId,kit,drop) {
    if (process.env.STUDIO_PACK_DOWNLOADS_ENABLED!=='true') return null;
    const path=packPath(userId,kit,drop);
    const storage=createSupabaseServiceClient().storage.from('creator-packs');
    const {data,error}=await storage.createSignedUrl(path,90,{download:'match-'+drop.id+'.zip'});
    if (error) {
      const {data:exists}=await storage.exists(path);
      if (!exists) return null;
      throw Error('Delivery unavailable');
    }
    return data.signedUrl;
  },
  async drops() {
    const data=raceData(await readMatches(),'both');
    return data ? verifiedDrops(data.yamal) : [];
  },
});

export const GET=workspace;
export const POST=workspace;
