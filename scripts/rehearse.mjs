import { spawn, spawnSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { auditWorker, verifyWorkerEnv } from './audit-worker.mjs';
import { deployedOrigin, rehearseHosts } from './compare-hosts.mjs';
import { readMetrics, stagingAccount } from './staging-metrics.mjs';

const [mode, ...extra] = process.argv.slice(2);
const remote = mode === 'deploy';
if (!['local', 'check', 'deploy'].includes(mode) || extra.length) {
  throw new Error('Expected check, local, or deploy with no other arguments');
}
const config = 'wrangler.staging.jsonc';
const staging = JSON.parse(readFileSync(config, 'utf8'));
if (staging.name !== 'yamalverse-staging' || staging.main !== 'cloudflare/staging.mjs' ||
    staging.workers_dev !== true || staging.assets.run_worker_first !== true || staging.vars.YV_ENVIRONMENT !== 'staging' ||
    staging.services.length !== 1 || staging.services[0].service !== staging.name ||
    staging.routes || staging.route || staging.env || staging.triggers || staging.preview_urls ||
    readdirSync('.').some(name => /^\.dev\.vars(?:\.|$)/.test(name))) {
  throw new Error('Unsafe staging configuration or local Wrangler credentials. Use a clean build.');
}
const settings = verifyWorkerEnv();
if (settings.NEXT_PUBLIC_CF_WEB_ANALYTICS_TOKEN) {
  throw new Error('Rebuild without the production web analytics token before staging.');
}

const wrangler = 'node_modules/.bin/wrangler';
const env = { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true',
  CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: 'false', CI: 'true' };
const flags = ['--config', config];
const output = '.wrangler/staging-dry-run';

function run(args, capture = false) {
  const result = spawnSync(wrangler, args, {
    env, stdio: capture ? ['ignore', 'pipe', 'inherit'] : 'inherit', encoding: 'utf8',
  });
  if (result.status !== 0) throw new Error('Staging command failed');
  return result.stdout;
}
run(['deploy', ...flags, '--dry-run', '--outdir', output]);
auditWorker(output);
if (mode === 'check') process.exit(0);

// The cleartext key lives only for this process. Wrangler and the Worker
// receive the digest. A deployment expires even if its caller disconnects.
const key = randomBytes(32).toString('hex');
const digest = createHash('sha256').update(key).digest('hex');
const vars = ['--var', 'YV_PREVIEW_DIGEST:' + digest, '--var', 'YV_PREVIEW_UNTIL:' + (Date.now() + 30 * 60_000)];
let origin = 'http://127.0.0.1:8788';

async function checkGate() {
  for (let i = 0; i < 45; i++) {
    const ready = await fetch(origin + '/robots.txt', {
      redirect: 'manual', signal: AbortSignal.timeout(3000),
    }).catch(() => null);
    if (ready?.ok && (await ready.text()).includes('Disallow: /')) break;
    if (i === 44) throw new Error('Staging robots check failed');
    await delay(1000);
  }
  for (const path of ['/', '/spain.png', '/_yv-pages/matches/158.html.gz']) {
    const response = await fetch(origin + path, { redirect: 'manual', signal: AbortSignal.timeout(10000) });
    await response.body?.cancel();
    if (response.status !== 401 || !response.headers.get('x-robots-tag')?.includes('noindex')) {
      throw new Error('Staging access check failed: ' + path);
    }
  }
  // A previous deployment also rejects anonymous reads. Wait for the new
  // access digest to reach this location before sampling any timed pages.
  let consecutive = 0;
  for (let attempt = 0; attempt < 30; attempt++) {
    const asset = await fetch(origin + '/spain.png', {
      method: 'HEAD', headers: { authorization: 'Bearer ' + key, connection: 'close' },
      redirect: 'manual', signal: AbortSignal.timeout(5000),
    });
    if (asset.status === 200 && asset.headers.get('content-type') === 'image/png' &&
        asset.headers.get('x-robots-tag')?.includes('noindex')) {
      if (!remote || ++consecutive === 3) return;
    } else if (asset.status === 401) {
      consecutive = 0;
    } else break;
    await delay(1000);
  }
  throw new Error('New staging access digest or public image not available');
}

let server, account;
try {
  if (remote) {
    account = stagingAccount(env);
    const expected = await account.origin();
    // A manual deploy may reuse a previous build. Recheck the public rows
    // after the audit, before publishing, without importing generated JS.
    const { snapshot } = await import('./refresh-cloudflare.mjs');
    const current = await snapshot(settings);
    const manifest = JSON.parse(readFileSync('.open-next/pages.json', 'utf8'));
    if (current.archive !== manifest.revisions.archive) {
      throw new Error('Public archive changed. Rebuild with npm run cf:stage:refresh.');
    }
    const deployed = run(['deploy', ...flags, ...vars, '--strict', '--no-autoconfig'], true);
    const startup = deployed.match(/Worker Startup Time:\s*([\d.]+)\s*ms/);
    console.log('Worker startup:', startup ? startup[1] + ' ms' : 'not reported');
    origin = deployedOrigin(deployed);
    if (expected !== origin) throw new Error('Deployment account changed; no staging credentials sent');
    // During key rotation requests can alternate between the previous and
    // new versions. Keep propagation outside the timed run; never retry a
    // timed request or include an authorization failure as a fast response.
    await delay(45000);
  } else {
    server = spawn(wrangler, ['dev', ...flags, ...vars, '--local', '--ip', '127.0.0.1',
      '--port', '8788', '--show-interactive-dev-session=false'], { env, stdio: 'inherit' });
  }
  await checkGate();
  const start = Date.now();
  const report = await rehearseHosts(origin, { key, collectFailures: remote });
  if (report.dynamic.some(result => !result.ok) || report.results.some(row => row.failed.length)) process.exitCode = 1;
  console.log('HTTP timings (ms), not Worker CPU. Staging:', origin);
  console.log(JSON.stringify(report));
  if (remote) {
    console.log('Waiting for staging invocation logs (up to 65s for ingestion)...');
    const metrics = await readMetrics(account, report, start);
    console.log(JSON.stringify({ metrics }));
    if (metrics.failures || metrics.missing || metrics.atBudget) process.exitCode = 1;
  }
} finally {
  server?.kill('SIGTERM');
}
