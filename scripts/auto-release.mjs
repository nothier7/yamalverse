import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { fingerprint, publicRows } from '../cloudflare/page-revisions.mjs';
import { refresh } from './refresh-post-match.mjs';
import { checkMain, snapshot } from './refresh-cloudflare.mjs';

const sha = /^[a-f0-9]{40}$/;
const repository = 'nothier7/yamalverse';
const evidencePath = 'scripts/backfills/post-match.json';
const bot = 'github-actions[bot] <41898282+github-actions[bot]@users.noreply.github.com>';

const runGit = args => execFileSync('git', args, {
  encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 15000, maxBuffer: 8 * 1024 * 1024,
  env: { PATH: process.env.PATH, GIT_NO_REPLACE_OBJECTS: '1' },
}).trim();

// A reviewed baseline pins the deployment code, workflows, dependencies,
// Worker and server endpoints. Only application assets and UI can vary.
export function routineSource(base, revision, git = runGit) {
  if (!sha.test(base) || !sha.test(revision)) return false;
  git(['merge-base', '--is-ancestor', base, revision]);
  const names = git(['diff', '--name-only', '--no-renames', '--no-ext-diff', '-z', base, revision]);
  return names.split('\0').filter(Boolean).every(name =>
    name === evidencePath || /^docs\/.*\.md$/.test(name) || name === 'README.md' ||
    /^src\/app\/(?!api\/|lib\/).+\.(?:tsx|css)$/.test(name) ||
    /^public\/.+\.(?:png|webp|jpg|woff2)$/.test(name));
}

// Repeat the inline workflow check immediately before uploading. Never let
// a post-match evidence commit implicitly authorize new code or config.
export function assertApprovedSource(env, git = runGit) {
  const { CF_APPROVED_SHA: approved, GITHUB_SHA: revision } = env;
  if (!sha.test(approved) || !sha.test(revision) || git(['rev-parse', 'HEAD']) !== revision) {
    throw Error('Expected approved and checked-out main revisions');
  }
  git(['merge-base', '--is-ancestor', approved, revision]);
  if (env.YV_RELEASE_LANE === 'routine') {
    if (approved !== env.CF_ROUTINE_BASE || !routineSource(approved, revision, git)) {
      throw Error('Routine release outside reviewed paths');
    }
    return;
  }
  git(['diff', '--quiet', '--no-ext-diff', '--ignore-submodules=none', approved, revision,
    '--', '.', ':(exclude)scripts/backfills/post-match.json']);
}

function committedEvidence(git, revision) {
  if (!/^100644 blob [0-9a-f]{40}\t/.test(git(['ls-tree', revision, '--', evidencePath]))) {
    throw Error('Expected a regular evidence file');
  }
  const file = git(['show', revision + ':' + evidencePath]);
  const { appearances } = JSON.parse(file);
  if (!Array.isArray(appearances) || file !== JSON.stringify({ appearances }, null, 2)) {
    throw Error('Unexpected evidence structure');
  }
  return appearances;
}

export function evidenceHistory(env, git = runGit) {
  assertApprovedSource(env, git);
  let parent = env.CF_APPROVED_SHA;
  const baseline = committedEvidence(git, parent);
  let current = baseline;
  const routine = env.YV_RELEASE_LANE === 'routine';
  const commits = git(['rev-list', '--reverse', parent + '..' + env.GITHUB_SHA,
    ...(routine ? ['--full-history', '--', evidencePath] : [])]).split('\n').filter(Boolean);
  for (const revision of commits) {
    if (!sha.test(revision)) throw Error('Unexpected evidence revision');
    const [parents, author, committer, time, message] = git(['show', '-s',
      '--format=%P%x00%an <%ae>%x00%cn <%ce>%x00%ct%x00%B', revision]).split('\0');
    if (routine && (!sha.test(parents) || !isDeepStrictEqual(committedEvidence(git, parents), current))) {
      throw Error('Unexpected evidence parent');
    }
    if ((!routine && parents !== parent) || author !== bot || committer !== bot || message !== 'Refresh verified match evidence' ||
        git(['diff', '--name-only', '--no-renames', '--no-ext-diff', parents, revision]) !== evidencePath) {
      throw Error('Expected a linear sequence of automated evidence commits only');
    }
    const next = committedEvidence(git, revision);
    // A delayed report can sort before a published one. Remove only new IDs
    // and require the entire pre-existing sequence, including timestamps, verbatim.
    const published = new Set(current.map(entry => entry.sheet.id));
    const retained = next.filter(entry => published.has(entry.sheet.id));
    const added = next.filter(entry => !published.has(entry.sheet.id));
    const ordered = next.every(({ sheet }, i) => Number.isSafeInteger(sheet.id) && sheet.id > 0 &&
      /^\d{4}-\d{2}-\d{2}$/.test(sheet.date) && (!i || next[i - 1].sheet.date < sheet.date));
    const stamp = added[0]?.verifiedAt;
    const lag = Number(time) * 1000 - Date.parse(stamp);
    // Verification precedes the commit within the ten-minute reconcile job.
    if (!ordered || new Set(next.map(entry => entry.sheet.id)).size !== next.length ||
        !isDeepStrictEqual(retained, current) || !added.length ||
        !Number.isFinite(lag) || lag < -1000 || lag > 600000 ||
        new Date(stamp).toISOString() !== stamp || added.some(entry => entry.verifiedAt !== stamp)) {
      throw Error('Expected only newly verified appearances');
    }
    current = next;
    parent = revision;
  }
  if (routine ? !isDeepStrictEqual(current, committedEvidence(git, env.GITHUB_SHA)) : parent !== env.GITHUB_SHA) {
    throw Error('Incomplete evidence history');
  }
  return { baseline, current };
}

// Git identities are not attestations. Reproduce the additions independently
// from ESPN and FotMob. Only the time of the original verification may differ.
export async function replayEvidence(rows, { baseline, current }, load) {
  const actual = await refresh(rows, baseline, load);
  const published = new Set(baseline.map(entry => entry.sheet.id));
  const expected = current.map(entry => {
    if (published.has(entry.sheet.id)) return entry;
    const copy = { ...entry };
    delete copy.verifiedAt;
    return copy;
  });
  if (!isDeepStrictEqual(JSON.parse(JSON.stringify(actual)), expected)) {
    throw Error('Source reports no longer reproduce the committed match details');
  }
}

async function checkEvidence(env) {
  const history = evidenceHistory(env);
  if (history.current === history.baseline) return;
  const { archive, digest } = await snapshot(env, fetch, history.current);
  if (digest !== env.YV_EXPECTED_DIGEST) throw Error('Evidence no longer matches the plan');
  const bytes = await (await publicRows(env, null)).arrayBuffer();
  if (await fingerprint(bytes) !== archive) throw Error('Archive changed before evidence replay');
  await replayEvidence(JSON.parse(new TextDecoder().decode(bytes)), history);
}

export function verifiedTrigger(event, run, jobsFor, revision) {
  if (event === 'workflow_dispatch') return true;
  if (event !== 'workflow_run' || run?.conclusion !== 'success' ||
      run.head_repository?.full_name !== repository || run.head_branch !== 'main' ||
      ![run.id, run.run_attempt].every(n => Number.isSafeInteger(n) && n > 0)) return false;
  if (run.path === '.github/workflows/quality.yml') {
    return run.event === 'push' && run.actor?.login === 'nothier7' && sha.test(revision) &&
      run.head_sha === revision && jobsFor(run.id, run.run_attempt)
        .some(job => job.name === 'check' && job.conclusion === 'success');
  }
  if (!['schedule', 'workflow_dispatch'].includes(run.event)) return false;
  const pitch = run.path === '.github/workflows/refresh-top-right.yml';
  if (!pitch && run.path !== '.github/workflows/refresh-post-match.yml') return false;
  const jobs = jobsFor(run.id, run.run_attempt);
  const passed = (name, step) => jobs.some(job => job.name === name && job.conclusion === 'success' &&
    job.steps?.some(s => s.name === step && s.conclusion === 'success'));
  // A video-only dispatch and a legacy Vercel run can both report success.
  return pitch ? passed('refresh', 'Export verified public Top Right aggregates') &&
    jobs.some(job => job.name === 'legacy-vercel' && job.conclusion === 'skipped')
    : passed('reconcile', 'Verify new match evidence');
}

export function needsRelease(revision, digest, marker) {
  if (!sha.test(revision) || !/^[a-f0-9]{64}$/.test(digest)) throw Error('Invalid release identity');
  const prior = /^yv-cf-production-v1-([a-f0-9]{40})-([a-f0-9]{64})-\d+-\d+$/.exec(marker);
  return prior?.[1] !== revision || prior[2] !== digest;
}

// A passing refresh job verifies data, not a pending application push.
// Only the verified quality trigger may introduce new application code.
export function routineRelease(env, run, previous, git = runGit) {
  if (env.GITHUB_EVENT_NAME !== 'workflow_run' ||
      !routineSource(env.CF_ROUTINE_BASE, env.GITHUB_SHA, git)) return false;
  if (run?.path === '.github/workflows/quality.yml') return true;
  if (!sha.test(previous)) return false;
  git(['merge-base', '--is-ancestor', previous, env.GITHUB_SHA]);
  return !git(['diff', '--name-only', '--no-renames', '--no-ext-diff', previous, env.GITHUB_SHA, '--', '.',
    ':(exclude)docs/**', ':(exclude)README.md', ':(exclude)' + evidencePath]);
}

async function plan(env) {
  const run = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, 'utf8')).workflow_run;
  const verified = verifiedTrigger(env.GITHUB_EVENT_NAME, run, (id, attempt) => JSON.parse(
    execFileSync('gh', ['api', 'repos/' + repository + '/actions/runs/' + id + '/attempts/' + attempt +
      '/jobs?per_page=100', '--jq', '.jobs'], {
      encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 15000,
      env: { PATH: env.PATH, HOME: env.HOME, GH_TOKEN: env.GH_TOKEN },
    })), env.GITHUB_SHA);
  if (!verified) return console.info('No verified refresh in this run.');
  if (!/^yv-pitch-v1-\d+-\d+$/.test(env.YV_PITCH_KEY)) throw Error('Unexpected public export');
  checkMain();
  const { digest } = await snapshot(env);
  const previous = /^yv-cf-production-v1-([a-f0-9]{40})-([a-f0-9]{64})-\d+-\d+$/.exec(env.YV_PREVIOUS_MARKER);
  if (previous && previous[2] === digest && runGit(['cat-file', '-t', previous[1]]) === 'commit' &&
      !runGit(['diff', '--name-only', '--no-renames', previous[1], env.GITHUB_SHA, '--', '.',
        ':(exclude)docs/**', ':(exclude)README.md'])) {
    return console.info('No public data or application changes.');
  }
  if (!needsRelease(env.GITHUB_SHA, digest, env.YV_PREVIOUS_MARKER)) {
    return console.info('Production release unchanged.');
  }
  const routine = routineRelease(env, run, previous?.[1]);
  appendFileSync(env.GITHUB_OUTPUT, 'digest=' + digest + '\npitch=' + env.YV_PITCH_KEY +
    '\nlane=' + (routine ? 'routine' : 'review') + '\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const check = process.argv[2] === 'evidence' ? checkEvidence : plan;
  check(process.env).catch(() => {
    console.error('Production stopped. Check the refresh run, approved code, public export and provider evidence.');
    process.exitCode = 1;
  });
}
