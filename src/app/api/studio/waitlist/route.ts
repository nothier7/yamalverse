import { createSupabaseServiceClient } from '../../../lib/supabaseServer';
import { createWaitlistHandler } from '../../../lib/creatorWaitlist';
import { isProduction } from '../../../lib/hosting';

export const POST = createWaitlistHandler(() => {
  // Local development and preview builds may share production credentials.
  if (!isProduction()) {
    const { hostname } = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? '');
    if (!['localhost', '127.0.0.1', '[::1]'].includes(hostname)) throw Error('Local database required');
  }
  return createSupabaseServiceClient();
});
