import { execFileSync } from 'node:child_process';
import { devNull } from 'node:os';
import { pathToFileURL } from 'node:url';
import { checkedWorkerVersion, checkReplica, productionWorker } from './production-worker.mjs';

const empty = value => Array.isArray(value) && value.length === 0;

function localReader({ PATH, HOME, CLOUDFLARE_ACCOUNT_ID }, run, request) {
  // Wrangler loads project dotenv files even for auth commands unless given
  // an explicit file. Never pass provider keys or CI credentials to it.
  const session = (...args) => JSON.parse(run('node_modules/.bin/wrangler',
    [...args, '--json', '--env-file', devNull], {
      env: { PATH, HOME, CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: 'false', WRANGLER_SEND_METRICS: 'false' },
      stdio: ['ignore', 'pipe', 'ignore'], encoding: 'utf8', timeout: 20_000,
    }));
  const { loggedIn, accounts } = session('whoami');
  const id = accounts?.length === 1 && accounts[0].id;
  if (!loggedIn || !/^[a-f0-9]{32}$/.test(id) || (CLOUDFLARE_ACCOUNT_ID && CLOUDFLARE_ACCOUNT_ID !== id)) {
    throw Error();
  }
  const { type, token } = session('auth', 'token');
  if (type !== 'oauth' || !token) throw Error();
  const base = 'https://api.cloudflare.com/client/v4/accounts/' + id + '/workers/';
  return async path => {
    const response = await request(base + path, {
      method: 'GET', redirect: 'error', signal: AbortSignal.timeout(15_000),
      headers: { authorization: 'Bearer ' + token },
    });
    if (!response.ok) throw Error();
    const data = await response.json();
    if (data.success !== true) throw Error();
    return data.result;
  };
}

export async function productionStatus(args, { env = process.env, run = execFileSync, request = fetch } = {}) {
  if (env.CI || env.GITHUB_ACTIONS) throw Error('Local Wrangler session required; do not run in CI.');
  const [sha, digest] = args;
  if (args.length !== 2 || !/^[a-f0-9]{40}$/.test(sha) || !/^[a-f0-9]{64}$/.test(digest)) {
    throw Error('Usage: node scripts/production-status.mjs <commit-sha> <data-digest>');
  }
  let phase = 'local Wrangler account';
  try {
    const read = localReader(env, run, request);
    const script = 'scripts/' + productionWorker + '/';
    const active = async () => {
      const { deployments } = await read(script + 'deployments');
      const versions = deployments[0]?.versions;
      if (versions?.length !== 1 || versions[0].percentage !== 100 ||
        !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(versions[0].version_id)) throw Error();
      return versions[0].version_id;
    };
    phase = 'single active version';
    const version = await active();
    phase = 'version, bindings and release annotation';
    const details = await read(script + 'versions/' + version);
    if (checkedWorkerVersion(checkReplica(details, false), version) !== 'yv:' + sha + ':' + digest) throw Error();
    phase = 'production exposure';
    const worker = await read('workers/' + productionWorker);
    const { schedules } = await read(script + 'schedules');
    const routes = [worker.routes, worker.references?.routes].filter(value => value !== undefined);
    if (worker.name !== productionWorker || worker.subdomain?.enabled !== false ||
        worker.subdomain.previews_enabled !== false || !empty(worker.references?.domains) ||
        !empty(schedules) || !routes.every(empty)) throw Error();
    phase = 'observability';
    const logging = worker.observability;
    if (logging?.redact_query_string !== true || logging.logs?.enabled !== true ||
        logging.logs.head_sampling_rate !== 0.01 || logging.logs.invocation_logs !== true ||
        logging.logs.persist === false || logging.traces?.enabled !== false) throw Error();
    phase = 'unchanged active version';
    if (await active() !== version) throw Error();
    return { worker: productionWorker, version, sha, digest, percentage: 100,
      cpuMs: details.resources.script_runtime.limits.cpu_ms, logSample: 0.01,
      queryRedaction: true, tracing: false, workersDev: false, previews: false,
      schedules: 0, domains: 0, routes: routes.length ? 'none reported' : 'not exposed; verify separately' };
  } catch {
    // Provider exceptions and Wrangler diagnostics can contain credentials.
    throw Error('Unable to confirm ' + phase + '.');
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    console.info(JSON.stringify(await productionStatus(process.argv.slice(2))));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
