import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { fingerprint, publicRows } from '../cloudflare/page-revisions.mjs';
import { publishedDeadline } from '../cloudflare/pitch-revision.mjs';
import { readPitchFile } from './prepare-pitch.mjs';
import { refresh } from './refresh-post-match.mjs';
import updates from './backfills/post-match.json' with { type: 'json' };

// Catch a service-role key pasted into a public build setting before even
// the first archive request. Supabase, not this check, authenticates the key.
function publicSettings({ NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_ANON_KEY: key }) {
  const project = /^https:\/\/([a-z0-9]+)\.supabase\.co\/?$/.exec(url)?.[1];
  let publishable = /^sb_publishable_[\w-]+$/.test(key);
  if (!publishable && /^[\w-]+\.[\w-]+\.[\w-]+$/.test(key)) {
    try {
      const info = JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString());
      publishable = info.role === 'anon' && info.ref === project;
    } catch { /* malformed key */ }
  }
  if (!project || !publishable) throw new Error('Expected a public Supabase key for this project');
  return { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_ANON_KEY: key };
}

// This check runs before npm ci. Reuse the reconciler, but never contact
// providers or publish new evidence from the read-only build job.
export async function snapshot(settings, request = fetch, appearances = updates.appearances, readPitch = readPitchFile) {
  const { digest: pitchDigest } = await readPitch();
  if (!/^[a-f0-9]{64}$/.test(pitchDigest)) throw new Error('Invalid Top Right digest');
  const config = publicSettings(settings);
  if (settings.PUBLISH_PITCH_REVISION === 'true' && !await publishedDeadline(pitchDigest, config, request)) {
    throw Error('Published Top Right revision is missing, expired or different from the restored export');
  }
  const response = await publicRows(config, null, (url, options) => request(url, {
    ...options, headers: { ...options.headers, Prefer: 'count=exact' },
  }));
  const bytes = await response.arrayBuffer();
  const rows = JSON.parse(new TextDecoder().decode(bytes));
  if (!Array.isArray(rows) || !rows.length ||
      response.headers.get('content-range') !== '0-' + (rows.length - 1) + '/' + rows.length) {
    throw new Error('Incomplete archive');
  }
  await refresh(rows, appearances, () => { throw new Error('Unreconciled match'); });
  const archive = await fingerprint(bytes);
  // A re-export of unchanged aggregates must not invalidate the marker.
  const digest = await fingerprint(new TextEncoder().encode(JSON.stringify([archive, appearances, pitchDigest])));
  return { archive, pitchDigest, digest };
}

export function needsBuild(digest, marker, force = false, stage = false) {
  const previous = /^yv-cf-(check|stage)-v1-([a-f0-9]{64})-\d+-\d+$/.exec(marker);
  return force || !previous || previous[1] !== (stage ? 'stage' : 'check') || previous[2] !== digest;
}

export function assertStageContext(env) {
  if (env.GITHUB_ACTIONS !== 'true' || env.GITHUB_REPOSITORY !== 'nothier7/yamalverse' ||
      env.GITHUB_REF !== 'refs/heads/main' || env.GITHUB_REF_PROTECTED !== 'true' ||
      !['schedule', 'workflow_dispatch'].includes(env.GITHUB_EVENT_NAME)) {
    throw new Error('Staging requires a protected main reconciliation');
  }
}

export function planRefresh(digest, env) {
  const stage = env.YV_STAGE === 'true';
  if (stage) assertStageContext(env);
  if (!needsBuild(digest, env.YV_PREVIOUS_MARKER, env.YV_FORCE_REBUILD === 'true', stage)) return 'skip';
  return stage ? 'stage' : 'audit';
}

export function verifySnapshot(current, expected, manifest) {
  if (!/^[a-f0-9]{64}$/.test(expected) || current.digest !== expected ||
      manifest.revisions?.archive !== current.archive || !current.pitchDigest ||
      manifest.pitchDigest !== current.pitchDigest) throw new Error('Stale build');
}

export function checkSource(ref, revision, latest) {
  if (ref !== 'refs/heads/main' || !/^[a-f0-9]{40}$/.test(revision) || revision !== latest) {
    throw new Error('Not the latest main commit');
  }
}

export function checkMain() {
  const run = (cmd, args) => execFileSync(cmd, args, {
    stdio: ['ignore', 'pipe', 'ignore'], encoding: 'utf8', timeout: 15_000,
    env: { PATH: process.env.PATH, HOME: process.env.HOME,
      ...(cmd === 'gh' && { GH_TOKEN: process.env.GH_TOKEN, GH_REPO: process.env.GITHUB_REPOSITORY }) },
  }).trim();
  checkSource(process.env.GITHUB_REF, run('git', ['rev-parse', 'HEAD']),
    run('gh', ['api', 'repos/{owner}/{repo}/git/ref/heads/main', '--jq', '.object.sha']));
}

export async function verifyCandidate(settings, expected, checkMarker = false) {
  verifySnapshot(await snapshot(settings), expected, JSON.parse(readFileSync('.open-next/pages.json', 'utf8')));
  if (checkMarker && readFileSync('.yv-cloudflare-check', 'utf8') !== expected) {
    throw new Error('Missing verified digest');
  }
  checkMain();
}

async function main(mode, env) {
  if (mode === 'check') {
    checkMain();
    const { digest } = await snapshot(env);
    const plan = planRefresh(digest, env);
    appendFileSync(env.GITHUB_OUTPUT,
      'rebuild=' + (plan === 'audit') + '\ndigest=' + digest + '\nstage_digest=' + (plan === 'stage' ? digest : '') + '\n');
    console.info('Verified archive:', plan);
  } else if (mode === 'verify') {
    await verifyCandidate(env, env.YV_EXPECTED_DIGEST);
    writeFileSync('.yv-cloudflare-check', env.YV_EXPECTED_DIGEST, { flag: 'wx' });
    console.info('Current staging candidate verified; no deployment performed.');
  } else throw new Error('Unsupported mode');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv[2], process.env).catch(() => {
    // Provider responses and subprocess diagnostics may include private data.
    console.error('Cloudflare refresh stopped. Check main, the latest Top Right export, public archive access and verified evidence.');
    process.exitCode = 1;
  });
}
