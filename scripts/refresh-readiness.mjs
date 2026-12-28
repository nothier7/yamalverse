import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const repo = 'nothier7/yamalverse';
const flag = 'RUN_REFRESH_JOBS_IN_ACTIONS';
const required = ['CRON_SECRET', 'NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY', 'OPENAI_API_KEY', 'PITCHAPI_KEY'];
const check = 'runner-preflight.yml';
const publishers = ['refresh-ai-insight.yml', 'refresh-top-right.yml'];

// No .env, secret contents, logs, workflow dispatch or repository mutations.
function github(path, select) {
  return JSON.parse(execFileSync('gh', [
    'api', '--hostname', 'github.com', '--method', 'GET', 'repos/' + repo + '/' + path, '--jq', select,
  ], { encoding: 'utf8', timeout: 15000, stdio: ['ignore', 'pipe', 'ignore'] }));
}

function latest(get, file, sha, earliest) {
  const run = get('actions/workflows/' + file + '/runs?branch=main&per_page=1',
    '.workflow_runs[0] | {id,run_attempt,head_sha,head_branch,event,status,conclusion,created_at}');
  if (run.head_sha !== sha || run.head_branch !== 'main' ||
      !(run.event === 'workflow_dispatch' || (file !== check && run.event === 'schedule')) ||
      run.status !== 'completed' || run.conclusion !== 'success' ||
      !(Date.parse(run.created_at) > earliest) || !Number.isSafeInteger(run.id) ||
      !Number.isSafeInteger(run.run_attempt)) return false;
  // The legacy and runner jobs share one workflow. A green run alone proves
  // neither that a particular job ran nor that it published via Actions.
  const jobs = get('actions/runs/' + run.id + '/attempts/' + run.run_attempt + '/jobs',
    '[.jobs[] | {name,conclusion}]');
  const succeeded = name => jobs.some(job => job.name === name && job.conclusion === 'success');
  if (file === check) return succeeded('check');
  return succeeded('refresh') && jobs.some(job => job.name === 'legacy-vercel' && job.conclusion === 'skipped');
}

export function refreshReadiness(get = github, now = Date.now()) {
  const branch = () => get('branches/main', '{protected,sha:.commit.sha}');
  const main = branch();
  const issues = [];
  if (!/^[a-f0-9]{40}$/.test(main.sha)) throw Error('Invalid main revision');
  if (main.protected !== true) issues.push('Protect main before adding production credentials.');
  const secrets = get('actions/secrets?per_page=100', '[.secrets[] | {name,updated_at}]');
  const workflows = get('actions/workflows?per_page=100', '[.workflows[] | {path,state}]');
  const settings = get('actions/variables?per_page=100',
    '{count:.total_count,flags:[.variables[] | select(.name=="' + flag + '") | {enabled:(.value=="true"),updated_at}]}');
  if (!Number.isSafeInteger(settings.count) || settings.count > 100 ||
      !Array.isArray(settings.flags) || settings.flags.length > 1 || settings.flags.length > settings.count) {
    throw Error('Incomplete settings');
  }
  const active = settings.flags[0];
  if (settings.flags.length && active?.enabled !== true) {
    issues.push('Remove ' + flag + ' to restore the legacy jobs; only true enables runners.');
  }
  let changed = 0;
  for (const name of required) {
    const date = Date.parse(secrets.find(secret => secret.name === name)?.updated_at);
    if (!Number.isFinite(date)) issues.push('Missing Actions secret: ' + name);
    else changed = Math.max(changed, date);
  }
  for (const file of [check, ...publishers]) {
    if (!workflows.some(w => w.path === '.github/workflows/' + file && w.state === 'active')) {
      issues.push('Missing or disabled: ' + file);
    }
  }
  if (!issues.length && !latest(get, check, main.sha, changed)) {
    issues.push('Run Check refresh runners on current main after the latest secret change.');
  }
  if (!issues.length && active) {
    const earliest = Math.max(changed, Date.parse(active.updated_at), now - 86400000);
    for (const file of publishers) {
      if (!latest(get, file, main.sha, earliest)) issues.push('No recent verified runner publication: ' + file);
    }
  }
  if (!issues.length) {
    const current = branch();
    if (current.sha !== main.sha || current.protected !== true) issues.push('Main changed during verification. Check again.');
  }
  const status = issues.length ? 'blocked' : active ? 'runners-verified' : 'ready-to-enable';
  return { repo, sha: main.sha, status, issues };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const result = refreshReadiness();
    console.info(JSON.stringify(result, null, 2));
    if (result.status !== 'runners-verified') process.exitCode = 1;
  } catch {
    console.error('Readiness unknown. Check gh access to main, Actions workflows, variables and secret metadata.');
    process.exitCode = 1;
  }
}
