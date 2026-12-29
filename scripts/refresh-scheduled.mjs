import { setTimeout as wait } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { SITE_ORIGIN } from '../src/app/lib/siteOrigin.ts';
import { generateScheduledInsight, InsightProviderError } from '../src/app/lib/ai-insights/generateHomeInsight.ts';
import { refreshSeason } from '../src/app/lib/pitchRefresh.ts';
import { syncRecentPassing } from '../src/app/lib/syncPassing.ts';
import { publishPitchRevision } from './publish-pitch-revision.mjs';

class RefreshError extends Error {}

export function refreshFailureMessage(error) {
  return error instanceof RefreshError || error instanceof InsightProviderError
    ? error.message : 'Scheduled refresh failed before revalidation.';
}

function validate(target) {
  const env = process.env;
  if (env.GITHUB_ACTIONS !== 'true' || env.GITHUB_REF !== 'refs/heads/main' ||
      env.RUN_REFRESH_JOBS_IN_ACTIONS !== 'true' || !['home-insight', 'top-right'].includes(target)) {
    throw new RefreshError('Expected an enabled production job on main.');
  }
  const required = ['CRON_SECRET', 'SUPABASE_SERVICE_ROLE_KEY', 'NEXT_PUBLIC_SUPABASE_URL',
    ...(target === 'home-insight' ? ['OPENAI_API_KEY'] : ['PITCHAPI_KEY', 'NEXT_PUBLIC_SUPABASE_ANON_KEY'])];
  for (const name of required) {
    if (!env[name]?.trim() || /\s/.test(env[name])) throw new RefreshError('Missing or invalid ' + name);
  }
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(env.NEXT_PUBLIC_SUPABASE_URL)) {
    throw new RefreshError('Invalid Supabase project URL.');
  }
  if (target === 'top-right' && !/^pk_live_[a-zA-Z0-9._-]{16,225}$/.test(env.PITCHAPI_KEY)) {
    throw new RefreshError('Invalid PitchAPI credentials.');
  }
}

async function notify(target, phase) {
  const url = new URL('/api/cron/revalidate', SITE_ORIGIN);
  url.search = new URLSearchParams({ target, phase }).toString();
  try {
    const response = await fetch(url, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(20_000),
      headers: {
        authorization: 'Bearer ' + process.env.CRON_SECRET,
        'x-refresh-project': process.env.NEXT_PUBLIC_SUPABASE_URL.replace(/\/$/, ''),
      },
    });
    const result = await response.json();
    if (response.status === 200 && result?.ok === true && result.target === target &&
        result.revalidated === (phase === 'publish')) return;
  } catch {
    // Do not log server responses, provider details or request headers.
  }
  throw new RefreshError(phase === 'check'
    ? 'Production cache preflight failed. Check the deployment, project and CRON_SECRET.'
    : 'Data saved; cache refresh failed. Retry revalidation only.');
}

export async function checkScheduledRefresh(target) {
  validate(target);
  await notify(target, 'check');
}

export async function runScheduledRefresh(target, {
  generate = generateScheduledInsight, refresh = refreshSeason, sync = syncRecentPassing, delay = wait,
  publishRevision = publishPitchRevision,
} = {}) {
  await checkScheduledRefresh(target);
  if (target === 'home-insight') {
    const { insight, angleType, sourceCount, attemptCount } = await generate();
    console.info({ insightId: insight.id, generatedAt: insight.generated_at, angleType, sourceCount, attemptCount });
  } else {
    const key = process.env.PITCHAPI_KEY;
    for (let pass = 1; pass <= 3; pass++) {
      const { updated, matches, remaining, failed } = await refresh(key);
      console.info({ pass, updated, matches, remaining, failed });
      if (remaining === 0) break;
      if (!Number.isSafeInteger(remaining) || remaining < 1 || pass === 3) {
        throw new RefreshError('Top Right refresh incomplete. Recheck remaining fixtures.');
      }
      if (failed || !updated) await delay(10_000);
    }
    const passing = await sync(key);
    if (passing.deferred) console.warn('::warning::Passing sync deferred. Check pending fixtures.');
    else console.info({ passing });
    if (process.env.PUBLISH_PITCH_REVISION === 'true') {
      try {
        await publishRevision();
      } catch {
        throw new RefreshError('Top Right data saved; revision not verified. Cache refresh withheld.');
      }
    }
  }
  await notify(target, 'publish');
  console.info({ target, revalidated: true });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const checkOnly = args.length === 2 && args[1] === '--check';
  if (!checkOnly && args.length !== 1) throw new RefreshError('Expected a refresh target and optional --check.');
  const action = checkOnly ? checkScheduledRefresh : runScheduledRefresh;
  action(args[0]).then(() => {
    if (checkOnly) console.info('Cache preflight passed. No provider call, publication or revalidation.');
  }).catch(error => {
    console.error(refreshFailureMessage(error));
    process.exitCode = 1;
  });
}
