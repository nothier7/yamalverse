import { spawnSync } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { isDeepStrictEqual } from 'node:util';

const worker = 'yamalverse-staging';
const ciOrigin = 'https://yamalverse-staging.thiernolad.workers.dev';

// An allowlist excludes route/account overrides, custom build commands,
// alternate environments, storage bindings and scheduled triggers.
export function verifyStagingConfig(config, filenames, ci = false) {
  const allowed = ['$schema', 'name', 'main', 'compatibility_date', 'compatibility_flags', 'workers_dev',
    'preview_urls', 'upload_source_maps', 'vars', 'observability', 'assets', 'services', 'minify'];
  if (Object.keys(config).some(key => !allowed.includes(key)) ||
      config.name !== worker || config.main !== 'cloudflare/staging.mjs' || config.workers_dev !== true ||
      config.minify !== true || config.preview_urls !== false || config.upload_source_maps !== false ||
      !isDeepStrictEqual(config.vars, { YV_ENVIRONMENT: 'staging' }) ||
      !isDeepStrictEqual(config.services, [{ binding: 'WORKER_SELF_REFERENCE', service: worker }]) ||
      !isDeepStrictEqual(config.assets, { directory: '.open-next/assets', binding: 'ASSETS',
        run_worker_first: true, html_handling: 'none', not_found_handling: 'none' }) ||
      filenames.some(name => /^\.dev\.vars(?:\.|$)/i.test(name) || ci && /^\.env(?:\.|$)/i.test(name))) {
    throw new Error('Unsafe staging configuration or local Wrangler credentials. Use a clean build.');
  }
}

export function ciWranglerEnv({ PATH, HOME, CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN }) {
  return { PATH, HOME, CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN };
}

// In CI use a scoped API token, never a Wrangler session. Inspect the existing
// target before upload, rather than trusting a name or URL supplied by a job.
export async function ciStagingOrigin(env, request = fetch) {
  const { CLOUDFLARE_ACCOUNT_ID: id, CLOUDFLARE_API_TOKEN: token } = env;
  if (!/^[a-f0-9]{32}$/.test(id) || !token || !/^[a-zA-Z0-9_.-]+$/.test(token)) {
    throw new Error('Missing or invalid staging account or token');
  }
  const url = 'https://api.cloudflare.com/client/v4/accounts/' + id + '/workers/workers/' + worker;
  let result;
  try {
    const response = await request(url, {
      redirect: 'error', signal: AbortSignal.timeout(15000), headers: { authorization: 'Bearer ' + token },
    });
    const data = await response.json();
    if (response.ok && data.success === true) result = data.result;
  } catch { /* Never log provider errors or responses. */ }
  if (result?.name !== worker || result.subdomain?.enabled !== true ||
      result.subdomain.previews_enabled !== false || result.subdomain.url !== ciOrigin ||
      !Array.isArray(result.references?.domains) || result.references.domains.length ||
      result.routes?.length || result.references.routes?.length) {
    throw new Error('Cannot confirm the isolated staging Worker');
  }
  return ciOrigin;
}

// Use the same Wrangler identity for deployment and read-only telemetry.
// Never print subprocess output, raw invocation headers, or Cloudflare errors.
function session(args, env) {
  const child = spawnSync('node_modules/.bin/wrangler', [...args, '--json'], {
    env, encoding: 'utf8', timeout: 20000, stdio: ['ignore', 'pipe', 'ignore'],
  });
  if (child.status !== 0) throw new Error('Wrangler login unavailable. Run npx wrangler login --device.');
  try { return JSON.parse(child.stdout); }
  catch { throw new Error('Wrangler returned an unreadable account response'); }
}

export function stagingAccount(env, observabilityToken) {
  const { loggedIn, accounts } = session(['whoami'], env);
  const id = accounts?.length === 1 ? accounts[0].id : null;
  if (!loggedIn || !/^[a-f0-9]{32}$/.test(id) ||
    (env.CLOUDFLARE_ACCOUNT_ID && env.CLOUDFLARE_ACCOUNT_ID !== id)) {
    throw new Error('Expected one authenticated staging account. Check npx wrangler whoami.');
  }
  const { token, type } = session(['auth', 'token'], env);
  if (!token || type !== 'oauth') throw new Error('Expected a Wrangler OAuth session');
  const base = 'https://api.cloudflare.com/client/v4/accounts/' + id + '/workers/';
  async function read(path, query) {
    const credential = path === 'observability/telemetry/query' && observabilityToken ? observabilityToken : token;
    const response = await fetch(base + path, {
      method: query ? 'POST' : 'GET', redirect: 'error', signal: AbortSignal.timeout(15000),
      headers: { authorization: 'Bearer ' + credential, 'content-type': 'application/json' },
      body: query ? JSON.stringify(query) : undefined,
    });
    if (!response.ok) throw new Error('Cloudflare read failed: HTTP ' + response.status);
    const data = await response.json();
    if (!data.success) throw new Error('Cloudflare read failed');
    return data.result;
  }
  return {
    async origin() {
      const { subdomain } = await read('subdomain');
      if (!/^[a-z0-9-]{1,63}$/.test(subdomain ?? '')) throw new Error('Missing workers.dev subdomain');
      return 'https://' + worker + '.' + subdomain + '.workers.dev';
    },
    async events(from, to, version) {
      const result = await read('observability/telemetry/query', {
        queryId: 'yv-staging-performance', view: 'events', limit: 200, timeframe: { from, to },
        parameters: { filters: [
          { key: '$workers.scriptName', operation: 'eq', type: 'string', value: worker },
          { key: '$workers.eventType', operation: 'eq', type: 'string', value: 'fetch' },
          { key: '$workers.scriptVersion.id', operation: 'eq', type: 'string', value: version },
        ] },
      });
      return result.events?.events ?? [];
    },
  };
}

function invocationRay(meta, w) {
  const parse = value => typeof value === 'string' && /^([a-f0-9]{1,32})(?:-[a-z]{3})?$/i.exec(value)?.[1].toLowerCase();
  const metadata = parse(meta?.rayId);
  const header = w.event?.request?.headers?.['cf-ray'];
  if (header == null) return metadata;
  const edge = parse(header);
  return edge && (meta?.rayId == null || metadata === edge) ? edge : null;
}

// Keep this allowlist independent of the cache marker: a missing marker on a
// preset is a regression, not permission to use the dynamic budget.
const control = '/top-right-lamine?season=2025&league=La+Liga&chart=radar&minutes=900&pair=progression';
const freeBudget = { targetMs: 7, limitMs: 10 };
const fastBudget = { targetMs: 10, limitMs: 10 };
const refreshBudget = { targetMs: 25, limitMs: 25 };
const renderBudget = { targetMs: 1000, limitMs: 2000 };

export function customProbesValid({ custom, dynamic, results }) {
  if (custom !== true || results.length || dynamic.length !== 10) return false;
  const seen = new Set();
  for (let i = 0; i < dynamic.length; i += 2) {
    const first = dynamic[i], repeat = dynamic[i + 1];
    if (first.round !== 'first' || repeat.round !== 'repeat' ||
        first.path !== repeat.path || seen.has(first.path)) return false;
    seen.add(first.path);
  }
  return seen.has(control) && dynamic.every(row =>
    row.ok === true && row.status === 200 && row.prebuilt === (row.path !== control));
}

function invocationIndex(events, version) {
  const rays = new Map();
  for (const event of events) {
    const w = event?.$workers;
    if (w?.scriptName !== worker || w.eventType !== 'fetch' || w.truncated ||
        (version && w.scriptVersion?.id !== version) ||
        !Number.isFinite(w.cpuTimeMs) || !Number.isFinite(w.wallTimeMs) ||
        w.cpuTimeMs < 0 || w.wallTimeMs < 0 || typeof w.outcome !== 'string') continue;
    const ray = invocationRay(event.$metadata, w);
    if (!ray) continue;
    rays.set(ray, rays.has(ray) ? null : {
      cpuMs: w.cpuTimeMs, wallMs: w.wallTimeMs, outcome: w.outcome,
    });
  }
  return rays;
}

export function joinInvocations(report, events, options) {
  return score(report, invocationIndex(events), options);
}

function score(report, rays, { paid = false } = {}) {
  const expected = [
    ...report.results.flatMap(row => row.rays.map((ray, i) => ({ path: row.path, round: i, ray }))),
    ...report.dynamic,
  ];
  const allowRender = paid === true && customProbesValid(report);
  const rows = expected.map(({ path, round, ray, scheduleCheck, home, ok, status, prebuilt }) => {
    const metric = rays.get(ray?.id.toLowerCase());
    rays.delete(ray?.id.toLowerCase());
    const measured = ['build-digest', 'isolate-digest', 'parse'].includes(scheduleCheck);
    // A cache miss or a Next fallback alone never earns a larger budget.
    const live = measured && ok === true && !report.custom && (
      (path === '/' && home === 'live' && prebuilt === true && status === 200) ||
      (path === '/_yv-profile/refresh' && status === 204)
    );
    let budget = paid === true ? fastBudget : freeBudget;
    if (paid === true && live) budget = refreshBudget;
    if (allowRender && path === control) budget = renderBudget;
    return { path, round, ...budget, ...metric, ...(measured && { scheduleCheck }),
      ...(live && path === '/' && { home: 'live' }) };
  });
  const missing = rows.filter(row => row.cpuMs === undefined).length;
  const failures = rows.filter(row => row.cpuMs !== undefined && (row.cpuMs > row.limitMs || row.outcome !== 'ok')).length;
  // Workers Logs truncates fractional milliseconds. A 10 could be 10.9.
  const atBudget = rows.filter(row => row.cpuMs === row.limitMs && row.outcome === 'ok').length;
  // Keep the release margin separate from the per-request CPU ceiling.
  const outsideTarget = rows.filter(row => row.cpuMs >= row.targetMs).length;
  return { missing, failures, atBudget, outsideTarget, rows };
}

// A duplicate within one source is ambiguous. Across snapshots/sources the
// same invocation is expected; any disagreement stays ambiguous forever.
function reconcile(rays, incoming) {
  for (const [id, value] of incoming) {
    if (!rays.has(id)) rays.set(id, value);
    else if (!isDeepStrictEqual(rays.get(id), value)) rays.set(id, null);
  }
}

export async function readMetrics(account, report, start, options, wait = delay) {
  const { live, version } = options;
  const end = Date.now() + 5000;
  if (!version || (live && live.version !== version)) {
    throw new Error('Cannot verify the staging Worker version for CPU measurements.');
  }
  const stored = new Map();
  let metrics;
  let denied = false;
  for (const ms of [15000, 20000, 30000]) {
    await wait(ms);
    const events = live?.events() ?? [];
    const rays = invocationIndex(events);
    const tailMissing = score(report, new Map(rays), options).missing;
    if (tailMissing && !denied) {
      try {
        const logs = await account.events(start - 5000, end, version);
        reconcile(stored, invocationIndex(logs, version));
      } catch (error) {
        const status = error?.message?.match(/HTTP \d{3}/)?.[0] ?? 'unavailable';
        denied = status === 'HTTP 403' || status === 'HTTP 401';
        console.warn('Workers Logs query: ' + status + (denied ? '. Check Workers Observability Read.' : '.'));
      }
    }
    reconcile(rays, stored);
    metrics = score(report, rays, options);
    metrics.sources = { tailMissing, storedRays: stored.size, ...live?.diagnostics() };
    if (!metrics.missing || (denied && !live)) break;
  }
  return metrics;
}
