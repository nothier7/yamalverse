import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { liveRevision } from '../cloudflare/page-revisions.mjs';
import { checkSource, needsBuild, snapshot, verifySnapshot } from './refresh-cloudflare.mjs';
import archive from './backfills/score-sequences.json' with { type: 'json' };
import historic from './backfills/team-sheets-2023-26.json' with { type: 'json' };
import autumn from './backfills/team-sheets-2026-autumn.json' with { type: 'json' };

const sheets = new Map([...historic, ...autumn].filter(row => row.id).map(row => [row.id, row]));
const rows = archive.reports.map(({ id, goals }) => {
  const sheet = sheets.get(id);
  return { ...sheet, result_score: sheet.score, start: sheet.selection === 'starting',
    goals: goals.filter(g => g.role === 'goal').length, assists: goals.filter(g => g.role === 'assist').length };
}).sort((a,b) => b.id - a.id);
const settings = {
  NEXT_PUBLIC_SUPABASE_URL: 'https://project.supabase.co', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'sb_publishable_example',
};
const serve = (log, total = log.length) => async () => Response.json(log, {
  headers: { 'content-range': '0-' + (log.length - 1) + '/' + total },
});
const marker = digest => 'yv-cf-check-v1-' + digest + '-123-1';

test('one ordered read matches the Worker revision and does not depend on unrelated commits', async () => {
  let reads = 0;
  const { archive, digest } = await snapshot(settings, async (url, options) => {
    reads++;
    assert.equal(url.href, 'https://project.supabase.co/rest/v1/yamal_matches?select=*&order=id.desc');
    assert.deepEqual(options.headers, {
      apikey: settings.NEXT_PUBLIC_SUPABASE_ANON_KEY, accept: 'application/json', Prefer: 'count=exact',
    });
    assert.equal(options.redirect, 'manual');
    return serve(rows)();
  }, []);
  assert.equal(reads, 1);
  assert.equal(archive, await liveRevision(settings, null, serve(rows)));
  assert.equal(needsBuild(digest, marker(digest)), false);
  for (const previous of [undefined, '', 'junk', marker(digest) + '-other']) assert.ok(needsBuild(digest, previous));
  assert.ok(needsBuild(digest, marker(digest), true));
});

test('service, wrong-project and malformed keys never leave the runner', async () => {
  const jwt = (role, ref) => 'header.' + Buffer.from(JSON.stringify({ role, ref })).toString('base64url') + '.signature';
  const build = (key, request) => snapshot({ ...settings, NEXT_PUBLIC_SUPABASE_ANON_KEY: key }, request, []);
  for (const key of ['sb_secret_example', 'hello.world.invalid', jwt('service_role', 'project'), jwt('anon', 'other')]) {
    await assert.rejects(build(key, () => assert.fail('unexpected request')), /public Supabase key/);
  }
  await build(jwt('anon', 'project'), serve(rows));
});

test('verified new matches and changes to the checked-in evidence both invalidate the marker', async () => {
  const extra = { ...rows[0], id: 999, date: '2027-02-03', result_score: '0-0', start: true,
    goals: 0, assists: 0, shots_total: 0 };
  const entry = {
    sheet: { ...extra, score: extra.result_score, selection: 'starting' },
    sequence: { id: extra.id, score: extra.result_score, goals: [] }, shots: { total_shots: 0 },
  };
  const request = serve([extra, ...rows]);
  const previous = await snapshot(settings, serve(rows), []);
  const post = await snapshot(settings, request, [entry]);
  const amended = await snapshot(settings, request, [{ ...entry, detail: { id: 999, touches: 14 } }]);
  assert.ok(needsBuild(post.digest, marker(previous.digest)));
  assert.equal(amended.archive, post.archive);
  assert.ok(needsBuild(amended.digest, marker(post.digest)));
});

test('a correction and a subsequent rollback each need a new audit even when no IDs change', async () => {
  const before = await snapshot(settings, serve(rows), []);
  const corrected = rows.map((row, i) => i === rows.length - 1 ? { ...row, minutes: 14 } : row);
  const after = await snapshot(settings, serve(corrected), []);
  assert.ok(needsBuild(after.digest, marker(before.digest)));
  assert.ok(needsBuild(before.digest, marker(after.digest)));
  const manifest = { revisions: { archive: after.archive } };
  verifySnapshot(after, after.digest, manifest);
  assert.throws(() => verifySnapshot(after, before.digest, manifest), /Stale build/);
  assert.throws(() => verifySnapshot(before, before.digest, manifest), /Stale build/);
  assert.throws(() => verifySnapshot(before, before.digest, {}), /Stale build/);
});

test('refuse partial archives, evidence conflicts and unverified games without looking up providers', async () => {
  await assert.rejects(snapshot(settings, serve(rows, rows.length + 1), []), /Incomplete archive/);
  await assert.rejects(snapshot(settings, serve(rows.slice(1)), []), /conflicts/);
  await assert.rejects(snapshot(settings, serve([{ ...rows[0], assists: 30 }, ...rows.slice(1)]), []), /conflicts/);
  const extra = { ...rows[0], id: 999, date: '2027-02-03' };
  await assert.rejects(snapshot(settings, serve([extra, ...rows]), []), /Check match #999/);
});

test('reject stale or non-main checkouts', () => {
  const sha = 'f'.repeat(40);
  checkSource('refs/heads/main', sha, sha);
  assert.throws(() => checkSource('refs/heads/main', sha, 'a'.repeat(40)), /latest/);
  assert.throws(() => checkSource('refs/heads/other', sha, sha), /latest/);
  assert.throws(() => checkSource('refs/heads/main', '', ''), /latest/);
});

test('only reconciled main or manual builds can audit; cache only a post-audit marker', async () => {
  const read = name => readFile(new URL('../.github/workflows/refresh-' + name + '.yml', import.meta.url), 'utf8');
  const caller = (await read('post-match')).split('  cloudflare:')[1].split('  comparisons:')[0];
  assert.match(caller, /needs: reconcile/);
  assert.match(caller, /!inputs.video_match && vars.CF_AUTO_REBUILD == 'true'/);
  assert.match(caller, /needs.reconcile.outputs.revision/);
  const job = await read('cloudflare');
  assert.match(job, /workflow_dispatch:/);
  assert.match(job, /workflow_call:/);
  assert.match(job, /if: github.ref == 'refs\/heads\/main'/);
  assert.match(job, /ref: \$\{\{ inputs.revision \|\| github.sha \}\}/);
  assert.match(job, /lookup-only: true/);
  assert.doesNotMatch(job + caller, /contents: write|secrets: inherit|upload-artifact|deploy|SERVICE_ROLE|CRON_SECRET/);
  for (const [, action] of job.matchAll(/uses: (\S+)/g)) assert.match(action, /^actions\/[a-z/-]+@[a-f\d]{40}$/);
  const sequence = ['.mjs check', 'npm ci', 'npm run cf:build', 'npm run cf:stage:check', '.mjs verify', 'actions/cache/save'];
  let position = -1;
  for (const command of sequence) {
    const next = job.indexOf(command, position + 1);
    assert.ok(next > position, command);
    position = next;
  }
  assert.equal(job.match(/if: steps.plan.outputs.rebuild == 'true'/g).length, 5);
  assert.deepEqual([...job.matchAll(/path: (\S+)/g)].map(m => m[1]), ['.yv-cloudflare-check', '.yv-cloudflare-check']);
});
