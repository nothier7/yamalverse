import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { fingerprint, publicRows } from '../cloudflare/page-revisions.mjs';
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
export async function snapshot(settings, request = fetch, appearances = updates.appearances) {
  const response = await publicRows(publicSettings(settings), null, (url, options) => request(url, {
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
  const digest = await fingerprint(new TextEncoder().encode(JSON.stringify([archive, appearances])));
  return { archive, digest };
}

export function needsBuild(digest, marker, force = false) {
  const previous = /^yv-cf-check-v1-([a-f0-9]{64})-\d+-\d+$/.exec(marker)?.[1];
  return force || digest !== previous;
}

export function verifySnapshot(current, expected, manifest) {
  if (!/^[a-f0-9]{64}$/.test(expected) || current.digest !== expected ||
      manifest.revisions?.archive !== current.archive) throw new Error('Stale build');
}

export function checkSource(ref, revision, latest) {
  if (ref !== 'refs/heads/main' || !/^[a-f0-9]{40}$/.test(revision) || revision !== latest) {
    throw new Error('Not the latest main commit');
  }
}

function checkMain() {
  const run = (cmd, args) => execFileSync(cmd, args, {
    stdio: ['ignore', 'pipe', 'ignore'], encoding: 'utf8', timeout: 15_000,
  }).trim();
  checkSource(process.env.GITHUB_REF, run('git', ['rev-parse', 'HEAD']),
    run('gh', ['api', 'repos/{owner}/{repo}/git/ref/heads/main', '--jq', '.object.sha']));
}

async function main(mode, env) {
  if (mode === 'check') {
    checkMain();
    const { digest } = await snapshot(env);
    const rebuild = needsBuild(digest, env.YV_PREVIOUS_MARKER, env.YV_FORCE_REBUILD === 'true');
    appendFileSync(env.GITHUB_OUTPUT, 'rebuild=' + rebuild + '\ndigest=' + digest + '\n');
    console.info(rebuild ? 'Rebuilding verified archive.' : 'No match changes; skipping build.');
  } else if (mode === 'verify') {
    verifySnapshot(await snapshot(env), env.YV_EXPECTED_DIGEST,
      JSON.parse(readFileSync('.open-next/pages.json', 'utf8')));
    checkMain();
    writeFileSync('.yv-cloudflare-check', env.YV_EXPECTED_DIGEST, { flag: 'wx' });
    console.info('Current staging candidate verified; no deployment performed.');
  } else throw new Error('Unsupported mode');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv[2], process.env).catch(() => {
    // Provider responses and subprocess diagnostics may include private data.
    console.error('Cloudflare refresh stopped. Check main, public archive access and verified evidence; retry on current data.');
    process.exitCode = 1;
  });
}
