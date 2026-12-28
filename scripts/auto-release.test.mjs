import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { assertApprovedSource, evidenceHistory, needsRelease, replayEvidence, verifiedTrigger } from './auto-release.mjs';
import archive from './backfills/score-sequences.json' with { type: 'json' };
import historic from './backfills/team-sheets-2023-26.json' with { type: 'json' };
import autumn from './backfills/team-sheets-2026-autumn.json' with { type: 'json' };

const revision = 'a'.repeat(40);
const approved = 'b'.repeat(40);
const digest = 'c'.repeat(64);
const run = {
  path: '.github/workflows/refresh-post-match.yml', head_repository: { full_name: 'nothier7/yamalverse' },
  head_branch: 'main', event: 'workflow_dispatch', conclusion: 'success', id: 41, run_attempt: 2,
};
const job = (name, step, conclusion = 'success') => ({
  name, conclusion: 'success', steps: [{ name: step, conclusion }],
});

test('only trusted main refreshes or a manual release can initiate a plan', () => {
  const unexpected = () => assert.fail('Unexpected jobs request');
  assert.equal(verifiedTrigger('workflow_dispatch', undefined, unexpected), true);
  assert.equal(verifiedTrigger('push', run, unexpected), false);
  for (const invalid of [{ conclusion: 'failure' }, { event: 'pull_request' }, { head_branch: 'topic' },
    { head_repository: { full_name: 'other/yamalverse' } }, { path: '.github/workflows/refresh-ai-insight.yml' },
    { id: '../' }, { run_attempt: 0 }]) {
    assert.equal(verifiedTrigger('workflow_run', { ...run, ...invalid }, unexpected), false);
  }
});

test('verify the successful step in the event attempt, not a green video-only or legacy job', () => {
  const reconcile = status => verifiedTrigger('workflow_run', run, (id, attempt) => {
    assert.deepEqual([id, attempt], [41, 2]);
    return [job('reconcile', 'Verify new match evidence', status)];
  });
  assert.ok(reconcile('success'));
  assert.ok(!reconcile('skipped'));
  const pitch = { ...run, path: '.github/workflows/refresh-top-right.yml', event: 'schedule' };
  const refresh = job('refresh', 'Export verified public Top Right aggregates');
  const skipped = { name: 'legacy-vercel', conclusion: 'skipped' };
  assert.ok(verifiedTrigger('workflow_run', pitch, () => [refresh, skipped]));
  assert.ok(!verifiedTrigger('workflow_run', pitch, () => [refresh, { ...skipped, conclusion: 'success' }]));
  assert.ok(!verifiedTrigger('workflow_run', pitch, () => [skipped, { ...refresh, steps: [] }]));
});

test('only the latest production marker with identical code and data suppresses a build', () => {
  const marker = 'yv-cf-production-v1-' + revision + '-' + digest + '-341-1';
  assert.ok(!needsRelease(revision, digest, marker));
  assert.ok(needsRelease(approved, digest, marker));
  assert.ok(needsRelease(revision, 'e'.repeat(64), marker));
  assert.ok(needsRelease(revision, digest, marker.replace('production', 'stage')));
  assert.ok(needsRelease(revision, digest, ''));
  assert.throws(() => needsRelease(revision, 'short', marker));
});

test('release requires checked out SHA, approved ancestor and identical tree except evidence', () => {
  const env = { CF_APPROVED_SHA: approved, GITHUB_SHA: revision };
  const calls = [];
  assertApprovedSource(env, args => { calls.push(args); return revision; });
  assert.deepEqual(calls, [
    ['rev-parse', 'HEAD'],
    ['merge-base', '--is-ancestor', approved, revision],
    ['diff', '--quiet', '--no-ext-diff', '--ignore-submodules=none', approved, revision,
      '--', '.', ':(exclude)scripts/backfills/post-match.json'],
  ]);
  assert.throws(() => assertApprovedSource(env, () => approved));
  assert.throws(() => assertApprovedSource({ ...env, CF_APPROVED_SHA: 'main' }, () => revision));
  for (const denied of ['merge-base', 'diff']) {
    assert.throws(() => assertApprovedSource(env, ([cmd]) => {
      if (cmd === denied) throw Error('git refused');
      return revision;
    }), /git refused/);
  }
});

test('only linear bot commits that append verified records without editing previous evidence qualify', () => {
  const env = { CF_APPROVED_SHA: approved, GITHUB_SHA: revision };
  const baseline = [{ sheet: { id: 341 }, detail: { keepers: { 24: 'Original' } } }];
  const added = { sheet: { id: 342 }, verifiedAt: '2026-12-22T21:04:03.000Z' };
  const bot = 'github-actions[bot] <41898282+github-actions[bot]@users.noreply.github.com>';
  const valid = {
    parents: approved, author: bot, committer: bot, time: Date.parse(added.verifiedAt) / 1000 + 120,
    path: 'scripts/backfills/post-match.json', mode: '100644', current: [...baseline, added],
  };
  function check(override) {
    const data = { ...valid, ...override };
    return evidenceHistory(env, ([cmd, arg]) => {
      if (cmd === 'rev-parse' || cmd === 'rev-list') return revision;
      if (cmd === 'merge-base' || arg === '--quiet') return '';
      if (cmd === 'ls-tree') return data.mode + ' blob ' + approved + '\t' + valid.path;
      if (cmd === 'diff') return data.path;
      if (cmd === 'show' && arg === '-s') return [data.parents, data.author, data.committer, data.time,
        'Refresh verified match evidence'].join('\0');
      if (cmd === 'show') return JSON.stringify({ appearances: arg.startsWith(approved) ? baseline : data.current }, null, 2);
      assert.fail('Unexpected git call');
    });
  }
  assert.deepEqual(check({}), { baseline, current: valid.current });
  for (const change of [
    { parents: approved + ' ' + revision }, { author: 'maintainer' }, { committer: 'maintainer' },
    { path: valid.path + '\npackage.json' }, { mode: '120000' }, { current: baseline }, { current: [added] },
    { current: [{ sheet: { id: 341 }, detail: {} }, added] }, { time: valid.time + 900 },
  ]) assert.throws(() => check(change));
});

test('an apparent bot commit still needs independently reproduced match details', async () => {
  const sheets = new Map([...historic, ...autumn].map(s => [s.id, s]));
  const rows = archive.reports.map(({ id, goals }) => {
    const s = sheets.get(id);
    return { ...s, result_score: s.score, start: s.selection === 'starting',
      goals: goals.filter(g => g.role === 'goal').length, assists: goals.filter(g => g.role === 'assist').length };
  });
  const id = 999;
  const row = { ...rows[0], id, date: '2027-01-20', result_score: '0-0', start: true, goals: 0, assists: 0, shots_total: 0 };
  rows.push(row);
  const entry = {
    sheet: { ...row, score: '0-0', selection: 'starting' }, sequence: { id, score: '0-0', goals: [] },
    recipients: { id }, substitution: { id }, shots: { total_shots: 0 }, detail: { id, keepers: { 24: 'Original' } },
  };
  const history = { baseline: [], current: [{ ...entry, verifiedAt: '2027-01-20T21:02:00.000Z' }] };
  await replayEvidence(rows, history, () => entry);
  await assert.rejects(replayEvidence(rows, history, () => ({ ...entry, detail: { id } })), /reproduce/);
  await assert.rejects(replayEvidence(rows, history, () => { throw Error('Provider unavailable'); }), /Check match/);
});

test('production is opt-in, serialized, scoped to protected main and never shares staging credentials', () => {
  const file = readFileSync(new URL('../.github/workflows/auto-release.yml', import.meta.url), 'utf8');
  const [plan, release] = file.split('\n  release:');
  for (const flag of ['CF_AUTO_RELEASE', 'RUN_REFRESH_JOBS_IN_ACTIONS', 'PUBLISH_PITCH_REVISION']) {
    assert.ok(plan.includes("vars." + flag + " == 'true'"));
  }
  assert.match(plan, /cancel-in-progress: false/);
  assert.match(plan, /github\.ref_protected/);
  assert.match(plan, /github\.ref == 'refs\/heads\/main'/);
  assert.match(plan, /github\.repository == 'nothier7\/yamalverse'/);
  assert.doesNotMatch(plan, /CLOUDFLARE_API_TOKEN|npm ci|environment:/);
  assert.doesNotMatch(file, /: write|SERVICE_ROLE|PITCHAPI_KEY|CRON_SECRET|staging|head_sha|refresh-ai-insight|download-artifact/);
  for (const [, action] of file.matchAll(/uses: (\S+)/g)) assert.match(action, /^actions\/[\w/-]+@[a-f0-9]{40}$/);
  assert.match(release, /needs\.plan\.outputs\.digest != ''[^]*environment: cloudflare-production/);
  assert.match(release, /fetch-depth: 0[^]*vars.CF_AUTO_PRODUCTION[^]*vars.CF_APPROVED_SHA[^]*merge-base --is-ancestor[^]*git diff --quiet[^]*npm ci/);
  assert.match(release, /git ls-tree HEAD[^]*auto-release\.mjs evidence[^]*npm ci/);
  assert.match(release, /needs\.plan.outputs.pitch[^]*cf:build[^]*refresh-cloudflare.mjs verify[^]*secrets.CLOUDFLARE_API_TOKEN[^]*production-deploy[^]*cache\/save[^]*yv-cf-production-v1-/);
  assert.equal(release.match(/secrets.CLOUDFLARE_API_TOKEN/g).length, 1);
});
