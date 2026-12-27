import { spawnSync } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';

const worker = 'yamalverse-staging';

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

export function stagingAccount(env) {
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
    const response = await fetch(base + path, {
      method: query ? 'POST' : 'GET', redirect: 'error', signal: AbortSignal.timeout(15000),
      headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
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
    async events(from, to) {
      const result = await read('observability/telemetry/query', {
        queryId: 'yv-staging-performance', view: 'events', limit: 200, timeframe: { from, to },
        parameters: { filters: [
          { key: '$workers.scriptName', operation: 'eq', type: 'string', value: worker },
          { key: '$workers.eventType', operation: 'eq', type: 'string', value: 'fetch' },
        ] },
      });
      return result.events?.events ?? [];
    },
  };
}

export function joinInvocations(report, events) {
  const rays = new Map();
  for (const { $metadata: meta, $workers: w } of events) {
    if (w?.scriptName !== worker || w.eventType !== 'fetch' || !meta?.rayId ||
        !Number.isFinite(w.cpuTimeMs) || !Number.isFinite(w.wallTimeMs) ||
        w.cpuTimeMs < 0 || w.wallTimeMs < 0 || typeof w.outcome !== 'string') continue;
    const ray = meta.rayId.toLowerCase().split('-')[0];
    rays.set(ray, rays.has(ray) ? null : {
      cpuMs: w.cpuTimeMs, wallMs: w.wallTimeMs, outcome: w.outcome,
    });
  }
  const expected = [
    ...report.results.flatMap(row => row.rays.map((ray, i) => ({ path: row.path, round: i, ray }))),
    ...report.dynamic,
  ];
  const rows = expected.map(({ path, round, ray }) => {
    const metric = rays.get(ray?.id.toLowerCase());
    rays.delete(ray?.id.toLowerCase());
    return { path, round, ...metric };
  });
  const missing = rows.filter(row => row.cpuMs === undefined).length;
  const failures = rows.filter(row => row.cpuMs !== undefined && (row.cpuMs > 10 || row.outcome !== 'ok')).length;
  // Workers Logs truncates fractional milliseconds. A 10 could be 10.9.
  const atBudget = rows.filter(row => row.cpuMs === 10 && row.outcome === 'ok').length;
  return { missing, failures, atBudget, rows };
}

export async function readMetrics(account, report, start) {
  const end = Date.now() + 5000;
  let metrics = joinInvocations(report, []);
  for (const ms of [15000, 20000, 30000]) {
    await delay(ms);
    try {
      metrics = joinInvocations(report, await account.events(start - 5000, end));
    } catch (error) {
      const status = error.message.match(/HTTP \d{3}/)?.[0] ?? 'unavailable';
      console.warn('Workers Logs query: ' + status + '. Check invocation metrics by Ray ID in the dashboard.');
      break;
    }
    if (!metrics.missing) break;
  }
  return metrics;
}
