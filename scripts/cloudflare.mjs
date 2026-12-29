import { spawnSync } from 'node:child_process';
import { realpathSync, unlinkSync, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseEnv } from 'node:util';

import { auditTransferInputs, auditWorker, publicKeys, renderWorkerEnv, verifyWorkerEnv } from './audit-worker.mjs';
import { precomputeCharts } from './precompute-charts.mjs';
import { cloudflareRelease, promoteVersion, releaseContext, verifyProductionConfig } from './production-worker.mjs';

const env = {
  ...process.env, NEXT_PUBLIC_HOSTING_PLATFORM: 'cloudflare',
  CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: 'false', WRANGLER_SEND_METRICS: 'false',
};
for (const file of ['.env.production.local', '.env.local', '.env.production', '.env']) {
  if (!existsSync(file)) continue;
  const settings = parseEnv(readFileSync(file, 'utf8'));
  for (const key of publicKeys) if (settings[key]) env[key] ??= settings[key];
}

function run(bin, ...args) {
  const result = spawnSync('node_modules/.bin/' + bin, args, { stdio: 'inherit', env });
  if (result.status !== 0) throw result.error ?? new Error(bin + ' failed');
}

const [command, ...args] = process.argv.slice(2);
if (command === 'build') {
  // CI receives the already projected, public file from the refresh runner.
  // For local builds keep the storage credential inside the export subprocess.
  if (!process.env.CI) {
    const files = ['.env', '.env.production', '.env.local', '.env.production.local'];
    const result = spawnSync(process.execPath, ['--experimental-strip-types',
      ...files.map(name => '--env-file-if-exists=' + name), 'scripts/prepare-pitch.mjs', 'export'],
    { stdio: 'inherit' });
    if (result.status !== 0) throw Error('Top Right export failed');
  }
  const { readPitchFile } = await import('./prepare-pitch.mjs');
  await readPitchFile();
  // OpenNext normally serializes ALL .env* files for the Worker, including
  // development credentials. Only public settings belong in the artifact.
  const modulePath = '.open-next/cloudflare/next-env.mjs';
  try {
    run('opennextjs-cloudflare', 'build', ...args);
  } finally {
    if (existsSync(modulePath)) writeFileSync(modulePath, renderWorkerEnv(env));
    // Next standalone and the adapter copy root dotenv files to build
    // intermediates. Remove only these generated copies, never the originals.
    for (const directory of ['.next/standalone', '.open-next/server-functions/default']) {
      for (const name of ['.env', '.env.production']) {
        const file = directory + '/' + name;
        if (existsSync(file) && realpathSync(file) === resolve(file) && existsSync(name) &&
          readFileSync(name).equals(readFileSync(file))) unlinkSync(file);
      }
    }
  }
  verifyWorkerEnv();
  const files = ['public/spain.png', 'public/yamal-logo.png',
    ...readdirSync('public/crests').filter(name => name.endsWith('.png')).map(name => 'public/crests/' + name),
    ...['latin-500', 'latin-800', 'latin-ext-800'].map(subset =>
      'node_modules/@fontsource/geist/files/geist-' + subset + '-normal.woff')];
  // Wrangler bundles JSON as JavaScript, even for an import used only by
  // the renderer. Send the same public assets as a lazy Text module.
  writeFileSync('.open-next/graphic-files.txt', JSON.stringify(Object.fromEntries(
    files.map(file => [file, readFileSync(file, 'base64')]))));
  const { renderBrowserLogos } = await import('./browser-logos.mjs');
  for (const [path, bytes] of await renderBrowserLogos()) {
    writeFileSync('.open-next/assets' + path, bytes);
  }
  const { preparePages } = await import('./prepare-pages.mjs');
  run('tsx', 'scripts/prepare-social.mts');
  const pages = await preparePages(env);
  console.log(Object.keys(pages.paths).length, 'public documents prepared');
  const charts = await precomputeCharts(env);
  console.log(Object.keys(charts).length, 'public charts prepared');
  writeFileSync('.open-next/assets/_headers', readFileSync('cloudflare/headers.txt'));
  writeFileSync('.open-next/release.json', JSON.stringify({ id: readFileSync('.next/BUILD_ID', 'utf8').trim() }));
} else if (command === 'check') {
  verifyWorkerEnv();
  run('wrangler', 'deploy', '--dry-run', '--outdir', '.wrangler/dry-run');
  auditWorker();
} else if (command === 'production-check' || command === 'production-deploy') {
  const config = 'wrangler.production.jsonc';
  const out = '.wrangler/production-dry-run';
  if (args.length) throw Error('Production audit does not accept deployment overrides');
  verifyProductionConfig(JSON.parse(readFileSync(config, 'utf8')), readdirSync('.'));
  const settings = verifyWorkerEnv();
  if (settings.NEXT_PUBLIC_GA_MEASUREMENT_ID && !/^G-[A-Z0-9]{10}$/.test(settings.NEXT_PUBLIC_GA_MEASUREMENT_ID)) {
    throw Error('Invalid production analytics measurement ID');
  }
  if (!/^[a-f0-9]{32}$/.test(settings.NEXT_PUBLIC_CF_WEB_ANALYTICS_TOKEN ?? '')) {
    throw Error('Expected a dedicated production build with the public Web Analytics site ID');
  }
  const deploy = command === 'production-deploy';
  const message = deploy ? releaseContext(process.env, settings) : null;
  const { snapshot, verifyCandidate } = await import('./refresh-cloudflare.mjs');
  const manifest = JSON.parse(readFileSync('.open-next/pages.json', 'utf8'));
  const current = await snapshot({ ...settings, PUBLISH_PITCH_REVISION: 'true' });
  if (manifest.pitchDigest !== current.pitchDigest || manifest.revisions?.archive !== current.archive) {
    throw Error('Rebuild production with the latest public data');
  }
  // Neither the dry-run nor the public data check needs deploy credentials.
  const audit = spawnSync('node_modules/.bin/wrangler',
    ['versions', 'upload', '--strict', '--dry-run', '--config', config, '--outdir', out], {
      stdio: 'inherit',
      env: { PATH: process.env.PATH, HOME: process.env.HOME, CI: 'true',
        CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: 'false', WRANGLER_SEND_METRICS: 'false' },
    });
  if (audit.status !== 0) throw Error('Production dry-run failed');
  auditWorker(out);
  auditTransferInputs();
  if (deploy) {
    const { assertApprovedSource } = await import('./auto-release.mjs');
    const verify = async () => {
      assertApprovedSource(process.env);
      verifyProductionConfig(JSON.parse(readFileSync(config, 'utf8')), readdirSync('.'));
      await verifyCandidate({ ...settings, PUBLISH_PITCH_REVISION: 'true' }, process.env.YV_EXPECTED_DIGEST, true);
    };
    const { checkWithRetry } = await import('./production-health.mjs');
    const build = JSON.parse(readFileSync('.open-next/release.json', 'utf8')).id;
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(build ?? '') || build !== process.env.YV_EXPECTED_BUILD) {
      throw Error('Missing production build identity');
    }
    const health = async phase => {
      console.info('Checking live production:', phase);
      await checkWithRetry({ build: phase === 'candidate' ? build : undefined });
    };
    try {
      console.log('Production Worker:', await promoteVersion({ ...cloudflareRelease(process.env, verify), health }, message));
    } catch (error) {
      if (error.message === 'Live checks failed; previous version restored') throw error;
      throw Error('Release not confirmed. Check active version, live site, main and production data.');
    }
  }
} else if (command === 'preview') {
  verifyWorkerEnv();
  if (readdirSync('.').some(name => /^\.dev\.vars(?:\.|$)/.test(name))) {
    throw new Error('Use a clean checkout without Wrangler .dev.vars files for local rehearsal.');
  }
  run('wrangler', 'dev', '--local', '--ip', '127.0.0.1', '--port', '8787', '--show-interactive-dev-session=false');
} else {
  throw new Error('Expected build, check, production-check, production-deploy or preview');
}
