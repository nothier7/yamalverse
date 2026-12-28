import { spawn, spawnSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync, unlinkSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { auditWorker, verifyWorkerEnv } from './audit-worker.mjs';
import { deployedVersion, startStagingTail, waitForRound } from './staging-tail.mjs';
import { afterExpiry, deployedOrigin, frankfurtVerified, homePairVerified, pitchChecksVerified,
  profileCustom, profileHome, rehearseHosts, refreshProbe } from './compare-hosts.mjs';
import { ciStagingOrigin, ciWranglerEnv, customProbesValid, readMetrics, stagingAccount, verifyStagingConfig } from './staging-metrics.mjs';

const [mode, ...extra] = process.argv.slice(2);
const ci = mode === 'ci';
const europe = mode === 'deploy-eu';
const remote = mode === 'deploy' || europe || ci;
const expiry = extra.includes('--expiry');
const profile = extra.includes('--profile');
const background = extra.includes('--background');
const missed = extra.includes('--missed-refresh');
const paid = extra.includes('--paid');
const custom = extra.includes('--custom');
const standardFlags = [expiry, profile, background, missed].filter(Boolean).length;
if (!['local', 'check', 'deploy', 'deploy-eu', 'ci'].includes(mode) ||
    extra.length !== standardFlags + Number(paid) + Number(custom) ||
    ((paid || standardFlags) && (!remote || ci)) ||
    (custom && (standardFlags || ci || mode === 'check')) ||
    (missed && !(background && expiry))) {
  throw new Error('Use --paid only on manual deploys. --custom excludes standard probes. --missed-refresh requires --expiry --background.');
}
const config = 'wrangler.staging.jsonc';
const staging = JSON.parse(readFileSync(config, 'utf8'));
verifyStagingConfig(staging, readdirSync('.'), ci);
const refresh = remote ? await import('./refresh-cloudflare.mjs') : null;
if (ci) refresh.assertStageContext(process.env);
// A remote rehearsal always requires a fresh matching public marker, even
// when the local shell has no publisher flag. This only performs a read.
const settings = { ...verifyWorkerEnv(), PUBLISH_PITCH_REVISION: 'true' };
if (settings.NEXT_PUBLIC_CF_WEB_ANALYTICS_TOKEN) {
  throw new Error('Rebuild without the production web analytics token before staging.');
}

const wrangler = 'node_modules/.bin/wrangler';
const env = { ...(ci ? ciWranglerEnv(process.env) : process.env),
  WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true',
  CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: 'false', CI: 'true' };
// The optional read-only credential is never a Wrangler deployment credential.
delete env.YV_CF_OBSERVABILITY_TOKEN;
const flags = ['--config', config];
if (europe) {
  // Manual measurements only. Same checked Worker, bindings and access
  // gate. Keep the temporary config beside the original for relative paths.
  const variant = '.yv-eu-' + randomBytes(12).toString('hex') + '.jsonc';
  const target = { ...staging, placement: { region: 'aws:eu-central-1' } };
  writeFileSync(variant, JSON.stringify(target), { flag: 'wx', mode: 0o600 });
  process.once('exit', () => unlinkSync(variant));
  flags[1] = variant;
}
const output = '.wrangler/staging-dry-run';

function run(args, capture = false) {
  const result = spawnSync(wrangler, args, {
    env, stdio: capture ? ['ignore', 'pipe', 'ignore'] : 'inherit', encoding: 'utf8',
  });
  if (result.status !== 0) throw new Error('Staging command failed');
  return result.stdout;
}
// CI already performed the dry-run without any deployment credentials.
// Scan those same files again, this time also checking for the actual token.
if (!ci) run(['deploy', ...flags, '--dry-run', '--outdir', output]);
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
      redirect: 'manual', signal: AbortSignal.timeout(3000), headers: { connection: 'close' },
    }).catch(() => null);
    if (ready?.ok && (await ready.text()).includes('Disallow: /')) break;
    if (i === 44) throw new Error('Staging robots check failed');
    await delay(1000);
  }
  for (const path of ['/', '/spain.png', '/_yv-pages/matches/158.html.gz']) {
    const response = await fetch(origin + path, {
      redirect: 'manual', signal: AbortSignal.timeout(10000), headers: { connection: 'close' },
    });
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
      // Check the profile route without writing a proof or warming the
      // homepage. An authorized HEAD is rejected with 404, not 401.
      if (background) {
        const probe = await fetch(origin + '/_yv-profile/refresh', {
          method: 'HEAD', headers: { authorization: 'Bearer ' + key, connection: 'close' },
          redirect: 'manual', signal: AbortSignal.timeout(5000),
        });
        if (probe.status === 401) {
          consecutive = 0;
          await delay(1000);
          continue;
        }
        if (probe.status !== 404 || !probe.headers.get('x-robots-tag')?.includes('noindex')) break;
      }
      if (!remote || ++consecutive === 3) return asset.headers.get('cf-ray')?.split('-')[0].toLowerCase();
    } else if (asset.status === 401) {
      consecutive = 0;
    } else break;
    await delay(1000);
  }
  throw new Error('New staging access digest or public image not available');
}

let server, account, tail, pace, version, live;
// Anonymous rejection exercises the gate only. It cannot warm the cache or
// write a proof, and its Ray ID is never included in a measured round.
async function checkTail() {
  await live?.confirm(async () => {
    const response = await fetch(origin + '/spain.png', {
      method: 'HEAD', redirect: 'manual', signal: AbortSignal.timeout(5000), headers: { connection: 'close' },
    });
    if (response.status !== 401 || !response.headers.get('x-robots-tag')?.includes('noindex')) {
      throw Error('Staging access changed between rounds.');
    }
    return response.headers.get('cf-ray')?.split('-')[0].toLowerCase();
  });
}

try {
  if (remote) {
    if (!ci) account = stagingAccount(env, process.env.YV_CF_OBSERVABILITY_TOKEN);
    const expected = ci ? await ciStagingOrigin(env) : await account.origin();
    // A manual deploy may reuse a previous build. Recheck the public rows
    // after the audit, before publishing, without importing generated JS.
    if (ci) {
      await refresh.verifyCandidate(settings, process.env.YV_EXPECTED_DIGEST, true);
    } else {
      const current = await refresh.snapshot(settings);
      const manifest = JSON.parse(readFileSync('.open-next/pages.json', 'utf8'));
      if (!manifest.pitchDigest || current.pitchDigest !== manifest.pitchDigest ||
          current.archive !== manifest.revisions.archive) {
        throw new Error('Public archive changed. Rebuild with npm run cf:stage:refresh.');
      }
    }
    const deployed = run(['deploy', ...flags, ...vars, '--strict', '--no-autoconfig'], true);
    version = deployedVersion(deployed);
    const startup = deployed.match(/Worker Startup Time:\s*([\d.]+)\s*ms/);
    console.log('Worker startup:', startup ? startup[1] + ' ms' : 'not reported');
    origin = deployedOrigin(deployed);
    if (expected !== origin) throw new Error('Deployment account changed; no staging credentials sent');
    if (!ci) tail = startStagingTail(wrangler, env);
    // During key rotation requests can alternate between the previous and
    // new versions. Keep propagation outside the timed run; never retry a
    // timed request or include an authorization failure as a fast response.
    await delay(45000);
  } else {
    server = spawn(wrangler, ['dev', ...flags, ...vars, '--local', '--ip', '127.0.0.1',
      '--port', '8788', '--show-interactive-dev-session=false'], { env, stdio: 'inherit' });
  }
  const gateRay = await checkGate();
  if (tail) {
    live = await tail.reader(gateRay, version);
    if (live) {
      version = live.version;
      // Live tail can sample bursts. Space requests outside the measured
      // intervals. Never retry a timed probe or substitute a later result.
      pace = () => delay(1250);
    }
    else console.warn('No version-matched live stream; querying Workers Logs instead.');
  }
  if (!custom) await standardRehearsal(Date.now());
  if (custom || paid) {
    if (!custom) await checkTail();
    const start = Date.now();
    const checks = await profileCustom(origin, { key, pace });
    console.log(JSON.stringify(checks));
    checkPlacement(checks);
    checkPitch(checks, custom || expiry);
    if (!customProbesValid(checks)) {
      console.error('Expected four prebuilt selections and one dynamic control, each first and repeat.');
      process.exitCode = 1;
    }
    if (remote) {
      const metrics = await readMetrics(account, checks, start, { paid, live, version });
      console.log(JSON.stringify({ metrics }));
      if (metrics.failures || metrics.missing || metrics.outsideTarget) process.exitCode = 1;
    }
    if (custom) console.log('Custom paths only. Run the standard rehearsal separately.');
  }
} catch (error) {
  if (!ci) throw error;
  console.error('Staging publish or verification failed. Check account, target isolation, archive and main; retry after correction.');
  process.exitCode = 1;
} finally {
  tail?.stop();
  server?.kill('SIGTERM');
}

function checkPlacement(report) {
  if (!europe) return;
  if (!frankfurtVerified(report)) {
    process.exitCode = 1;
    console.error('Missing or different execution placement. Do not count this as a Frankfurt pass.');
  } else console.log('Worker execution placement: remote-FRA for all samples in this suite.');
}

function checkPitch(report, fresh = true) {
  if (!pitchChecksVerified(report, fresh)) {
    process.exitCode = 1;
    console.error('Missing or unexpected Top Right revision lookup or cache hit. Exclude this timing.');
  }
}

async function standardRehearsal(start) {
  async function refreshProof(round) {
    const result = { ...await refreshProbe(origin, { key }), round };
    console.log(JSON.stringify({ background: result }));
    return result;
  }
  const refreshes = background ? [await refreshProof('cold')] : [];
  const charts = JSON.parse(readFileSync('.open-next/charts.json', 'utf8'));
  const maps = Object.keys(charts).filter(path => path.startsWith('/fouls-drawn/map/chart?locale=en&card=red&v='));
  if (maps.length !== 1) throw Error('Missing or ambiguous red-card preview. Rebuild with npm run cf:build.');
  const report = await rehearseHosts(origin, { key, pace, collectFailures: remote, mapImage: maps[0] });
  if (report.dynamic.some(result => !result.ok) || report.results.some(row => row.failed.length)) process.exitCode = 1;
  console.log('HTTP timings (ms), not Worker CPU. Staging:', origin);
  console.log(JSON.stringify(report));
  checkPitch(report);
  const marker = JSON.parse(readFileSync('.open-next/pages.json', 'utf8')).archiveMarker;
  console.log('First home archive check:', report.dynamic[0]?.revision ?? 'unknown');
  if (!homePairVerified(report.dynamic, { marker, background })) {
    process.exitCode = 1;
    console.error('Unexpected first or repeat homepage proof or archive check. Exclude this timing.');
  }
  if (ci) {
    // The archive or main may have moved during propagation and HTTP checks.
    await refresh.verifyCandidate(settings, process.env.YV_EXPECTED_DIGEST, true);
    console.log('HTTP checks only. CPU usage not verified; no production approval.');
  } else if (remote) {
    if (expiry) {
      // Count from the last response, not the start of the upload. Leave
      // the real caches untouched, including any still-warm isolate.
      console.log('Waiting for the five-minute cache lifetime to elapse...');
      const deadline = Date.now() + 305000;
      if (missed) {
        console.log('Skipping the second background refresh. Require a live check at expiry, then cache.');
      } else if (background) {
        // One scheduled refresh after four minutes; do not touch the
        // archive or homepage document before its original deadline.
        const nextCheck = start + 240000;
        await waitForRound(nextCheck, checkTail);
        refreshes.push(await refreshProof('expiry'));
      }
      await waitForRound(deadline, checkTail);
      const next = await afterExpiry(origin, { key, pace });
      console.log(JSON.stringify(next));
      if (!homePairVerified(next.dynamic, { marker, background: background && !missed }) ||
          next.dynamic.some(row => !row.ok)) {
        process.exitCode = 1;
        console.error('Expired or repeat checks failed. Exclude this timing.');
      }
      report.dynamic.push(...next.dynamic);
    }
    if (profile) {
      const probe = await profileHome(origin, { key, pace });
      console.log(JSON.stringify(probe));
      if (probe.dynamic.some(row => !row.ok)) process.exitCode = 1;
      report.dynamic.push(...probe.dynamic);
    }
    report.dynamic.push(...refreshes);
    checkPlacement(report);
    console.log('Waiting for staging invocation logs (up to 65s for ingestion)...');
    const metrics = await readMetrics(account, report, start, { paid, live, version });
    console.log(JSON.stringify({ metrics }));
    if (metrics.failures || metrics.missing || metrics.outsideTarget) process.exitCode = 1;
  }
}
