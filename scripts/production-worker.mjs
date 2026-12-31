import { isDeepStrictEqual } from 'node:util';
import { spawnSync } from 'node:child_process';

export const productionWorker = 'yamalverse-production';

// Pin the complete shape. Even a nested override can change which code,
// bindings or assets Wrangler publishes. Never include rejected values in errors.
const expected = {
  $schema: 'node_modules/wrangler/config-schema.json',
  name: productionWorker,
  main: 'cloudflare/worker.mjs',
  minify: true,
  compatibility_date: '2026-12-01',
  compatibility_flags: ['nodejs_compat', 'global_fetch_strictly_public'],
  workers_dev: false,
  preview_urls: false,
  upload_source_maps: false,
  vars: { YV_ENVIRONMENT: 'production' },
  limits: { cpu_ms: 2000 },
  observability: {
    redact_query_string: true,
    logs: { enabled: true, invocation_logs: true, head_sampling_rate: 0.01 },
    traces: { enabled: false },
  },
  assets: {
    directory: '.open-next/assets', binding: 'ASSETS',
    run_worker_first: ['/_yv-pages/*'], html_handling: 'none', not_found_handling: 'none',
  },
  services: [{ binding: 'WORKER_SELF_REFERENCE', service: productionWorker }],
  d1_databases: [{
    binding: 'YV_PUBLIC_DB', database_name: 'yamalverse-public',
    database_id: '52bab647-37ab-4360-8cf3-79d2598e3ca4',
  }],
};

export function verifyProductionConfig(config, filenames = []) {
  if (!isDeepStrictEqual(config, expected)) {
    throw new Error('Unsafe production Worker configuration. Check the isolated Worker settings.');
  }
  if (filenames.some(name => /^\.dev\.vars(?:\.|$)/i.test(name))) {
    throw new Error('Use a checkout without local Wrangler credentials.');
  }
}

const versionId = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;

export function releaseContext(env, settings) {
  if (env.GITHUB_ACTIONS !== 'true' || env.GITHUB_REPOSITORY !== 'nothier7/yamalverse' ||
      env.GITHUB_REF_PROTECTED !== 'true' || env.GITHUB_REF !== 'refs/heads/main' ||
      !['workflow_dispatch', 'workflow_run'].includes(env.GITHUB_EVENT_NAME) ||
      env.CF_AUTO_PRODUCTION !== 'true' || env.PUBLISH_PITCH_REVISION !== 'true' ||
      !/^[a-f0-9]{40}$/.test(env.GITHUB_SHA) || !/^[a-f0-9]{40}$/.test(env.CF_APPROVED_SHA) ||
      !/^[a-f0-9]{64}$/.test(env.YV_EXPECTED_DIGEST) || !env.GH_TOKEN ||
      !/^[a-f0-9]{32}$/.test(env.CLOUDFLARE_ACCOUNT_ID) || !env.CLOUDFLARE_API_TOKEN ||
      !settings.NEXT_PUBLIC_CF_WEB_ANALYTICS_TOKEN ||
      settings.NEXT_PUBLIC_CF_WEB_ANALYTICS_TOKEN !== env.NEXT_PUBLIC_CF_WEB_ANALYTICS_TOKEN ||
      (settings.NEXT_PUBLIC_GA_MEASUREMENT_ID || '') !== (env.NEXT_PUBLIC_GA_MEASUREMENT_ID || '')) {
    throw Error('Expected an approved Cloudflare production release on protected main');
  }
  return 'yv:' + env.GITHUB_SHA + ':' + env.YV_EXPECTED_DIGEST;
}

export function checkedWorkerVersion(version, id) {
  const bindings = version?.resources?.bindings ?? [];
  const required = {
    ASSETS: 'assets', WORKER_SELF_REFERENCE: 'service', YV_ENVIRONMENT: 'plain_text',
    CRON_SECRET: 'secret_text', SUPABASE_SERVICE_ROLE_KEY: 'secret_text',
  };
  if (!versionId.test(id) || version?.id !== id || bindings.length !== Object.keys(required).length ||
      !Object.entries(required).every(([name, type]) => bindings.some(b => b.name === name && b.type === type)) ||
      version.resources.script_runtime?.limits?.cpu_ms !== expected.limits.cpu_ms ||
      bindings.find(b => b.name === 'WORKER_SELF_REFERENCE').service !== productionWorker ||
      bindings.find(b => b.name === 'WORKER_SELF_REFERENCE').environment !== 'production' ||
      bindings.find(b => b.name === 'YV_ENVIRONMENT').text !== 'production') {
    throw Error('Production bindings do not match the reviewed Worker');
  }
  return version.annotations?.['workers/message'];
}

// A rollback can target a pre-D1 Worker. Only the exact production binding
// may be removed from the comparison with the previous set of secrets.
export function checkReplica(version, required) {
  const bindings = version?.resources?.bindings;
  if (!Array.isArray(bindings)) throw Error('Missing Worker bindings');
  const [db] = expected.d1_databases;
  const replicas = bindings.filter(b => b?.name === db.binding);
  if (!required && !replicas.length) return version;
  if (replicas.length !== 1 || replicas[0].type !== 'd1' || replicas[0].id !== db.database_id) {
    throw Error('Incorrect production D1 bindings');
  }
  return { ...version, resources: { ...version.resources, bindings: bindings.filter(b => b !== replicas[0]) } };
}

// A version upload cannot change traffic, routes, DNS or schedule settings.
// Verify the exact new version and recheck main + data after asset transfer.
export async function promoteVersion({ readActive, readVersion: inspect, run, verify, health }, message) {
  await verify();
  const before = await readActive();
  const readVersion = async id => checkReplica(await inspect(id), id !== before);
  const previous = checkedWorkerVersion(await readVersion(before), before);
  if (previous === message) {
    // A rebuild of identical code and data has a fresh Next build ID.
    await health?.('unchanged');
    if (health && await readActive() !== before) throw Error('Concurrent deployment during verification');
    return 'unchanged';
  }
  await health?.('baseline');
  const output = run(['upload', '--strict', '--message', message]);
  const id = output.match(/^Worker Version ID:\s+([a-f0-9-]+)\s*$/m)?.[1];
  if (!id || !versionId.test(id) || id === before ||
      checkedWorkerVersion(await readVersion(id), id) !== message) throw Error('Unverified upload');
  await verify();
  if (await readActive() !== before) throw Error('Concurrent deployment; leaving existing traffic unchanged');
  try {
    run(['deploy', id + '@100%', '--yes', '--message', message]);
  } catch {
    // An interrupted command may have completed at Cloudflare.
    if (await readActive() !== id) throw Error('Activation was not confirmed');
  }
  if (await readActive() !== id) throw Error('Deployment not confirmed; inspect active version');
  try {
    await health?.('candidate');
  } catch {
    if (checkedWorkerVersion(await readVersion(before), before) !== previous || await readActive() !== id) {
      throw Error('Concurrent deployment; no automatic rollback');
    }
    run(['deploy', before + '@100%', '--yes', '--message', 'Restore previous healthy version']);
    if (await readActive() !== before) throw Error('Rollback not confirmed; inspect production');
    await health('restored');
    throw Error('Live checks failed; previous version restored');
  }
  if (health && await readActive() !== id) throw Error('Concurrent deployment during verification');
  return 'deployed';
}

export function cloudflareRelease(env, verify) {
  const base = 'https://api.cloudflare.com/client/v4/accounts/' + env.CLOUDFLARE_ACCOUNT_ID +
    '/workers/scripts/' + productionWorker;
  async function read(path) {
    const response = await fetch(base + path, {
      redirect: 'error', signal: AbortSignal.timeout(15_000),
      headers: { Authorization: 'Bearer ' + env.CLOUDFLARE_API_TOKEN },
    });
    if (!response.ok) throw Error('Production state unavailable');
    return (await response.json()).result;
  }
  return {
    verify,
    readVersion: id => read('/versions/' + id),
    async readActive() {
      const { deployments } = await read('/deployments');
      const versions = deployments[0]?.versions;
      if (versions?.length !== 1 || versions[0].percentage !== 100 ||
          !versionId.test(versions[0].version_id)) throw Error('Expected a single active production version');
      return versions[0].version_id;
    },
    run(args) {
      const result = spawnSync('node_modules/.bin/wrangler',
        ['versions', ...args, '--config', 'wrangler.production.jsonc'], {
          encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 8 * 1024 * 1024,
          env: { PATH: env.PATH, HOME: env.HOME, CI: 'true', NO_COLOR: '1',
            CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: 'false', WRANGLER_SEND_METRICS: 'false',
            CLOUDFLARE_ACCOUNT_ID: env.CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN: env.CLOUDFLARE_API_TOKEN },
        });
      if (result.status !== 0) throw Error('Production version command failed');
      return result.stdout;
    },
  };
}
