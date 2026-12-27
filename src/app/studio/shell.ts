import { readProject } from '../lib/creatorStudio.ts';
import { billingConfig } from '../lib/studioBillingStripe.ts';

// Only public project settings and feature switches cross the editor boundary.
// Membership, saved kits and downloads are resolved by the private APIs.
export function studioShell(
  query: Parameters<typeof readProject>[0],
  env: Record<string, string | undefined> = process.env,
) {
  const billing = env.STUDIO_BILLING_ENABLED === 'true';
  const automatic = env.STUDIO_PACK_DOWNLOADS_ENABLED === 'true';
  return {
    // Even an incomplete billing configuration must bypass the public snapshot.
    snapshot: !billing && !automatic && !Object.keys(query).length ? 'public' : undefined,
    enabled: billing && billingConfig(env) !== null,
    automatic,
    initial: readProject(query),
  };
}
