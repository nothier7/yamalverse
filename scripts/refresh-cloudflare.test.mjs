import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { liveRevision } from '../cloudflare/page-revisions.mjs';
import { checkSource, needsBuild, planRefresh, snapshot as readSnapshot, verifySnapshot } from './refresh-cloudflare.mjs';
import { ciStagingOrigin, ciWranglerEnv, verifyStagingConfig } from './staging-metrics.mjs';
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
const pitchDigest = 'a'.repeat(64);
const snapshot = (config, request, appearances) => readSnapshot(config, request, appearances, () => ({ digest: pitchDigest }));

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

test('the opted-in build rejects a stale export after a same-count correction, including rollback', async () => {
  const config = { ...settings, PUBLISH_PITCH_REVISION: 'true' };
  const revision = { digest: pitchDigest, checked: Date.now() };
  const request = (url, options) => {
    if (url.pathname === '/rest/v1/yamal_pitch_revision') {
      assert.equal(options.headers.apikey, settings.NEXT_PUBLIC_SUPABASE_ANON_KEY);
      return Response.json([revision]);
    }
    return serve(rows)();
  };
  const original = await snapshot(config, request, []);
  revision.digest = 'b'.repeat(64);
  await assert.rejects(snapshot(config, request, []), /restored export/);
  revision.digest = pitchDigest;
  assert.deepEqual(await snapshot(config, request, []), original);
  revision.checked -= 86_400_000;
  await assert.rejects(snapshot(config, request, []), /expired/);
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
  const manifest = { revisions: { archive: after.archive }, pitchDigest };
  verifySnapshot(after, after.digest, manifest);
  assert.throws(() => verifySnapshot(after, before.digest, manifest), /Stale build/);
  assert.throws(() => verifySnapshot(before, before.digest, manifest), /Stale build/);
  assert.throws(() => verifySnapshot(before, before.digest, {}), /Stale build/);
});

test('Top Right corrections invalidate both the plan and the built manifest, not just a new export time', async () => {
  const before = await snapshot(settings, serve(rows), []);
  const manifest = { revisions: { archive: before.archive }, pitchDigest };
  const read = digest => readSnapshot(settings, serve(rows), [], () => ({ digest, exportedAt: 'later' }));
  const same = await read(pitchDigest);
  assert.equal(needsBuild(same.digest, marker(before.digest)), false);
  const changed = await read('b'.repeat(64));
  assert.equal(changed.archive, before.archive);
  assert.ok(needsBuild(changed.digest, marker(before.digest)));
  assert.throws(() => verifySnapshot(changed, changed.digest, manifest), /Stale build/);
  const next = { ...manifest, pitchDigest: changed.pitchDigest };
  assert.throws(() => verifySnapshot(changed, before.digest, next), /Stale build/);
  assert.throws(() => verifySnapshot(changed, changed.digest, { revisions: manifest.revisions }), /Stale build/);
  verifySnapshot(changed, changed.digest, next);
  await assert.rejects(read(undefined), /Invalid Top Right digest/);
  await assert.rejects(readSnapshot(settings, () => assert.fail(), [], () => { throw Error('Expired'); }), /Expired/);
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

test('audit-only runs never suppress a publish; only protected main reconciliations can stage', () => {
  const digest = 'a'.repeat(64);
  const env = {
    GITHUB_ACTIONS: 'true', GITHUB_REF: 'refs/heads/main', GITHUB_REF_PROTECTED: 'true',
    GITHUB_REPOSITORY: 'nothier7/yamalverse', GITHUB_EVENT_NAME: 'schedule', YV_STAGE: 'true',
  };
  const audit = marker(digest);
  const staged = audit.replace('check', 'stage');
  assert.equal(planRefresh(digest, {}), 'audit');
  assert.equal(planRefresh(digest, { YV_PREVIOUS_MARKER: audit }), 'skip');
  assert.equal(planRefresh(digest, { YV_PREVIOUS_MARKER: audit, YV_FORCE_REBUILD: 'true' }), 'audit');
  assert.equal(planRefresh(digest, { YV_PREVIOUS_MARKER: staged }), 'audit');
  assert.equal(planRefresh(digest, { ...env, YV_PREVIOUS_MARKER: audit }), 'stage');
  assert.equal(planRefresh(digest, { ...env, YV_PREVIOUS_MARKER: staged }), 'skip');
  assert.equal(planRefresh(digest, { ...env, YV_PREVIOUS_MARKER: staged, YV_FORCE_REBUILD: 'true' }), 'stage');
  assert.equal(planRefresh('b'.repeat(64), { ...env, YV_PREVIOUS_MARKER: staged }), 'stage');
  assert.equal(planRefresh(digest, { ...env, GITHUB_EVENT_NAME: 'workflow_dispatch' }), 'stage');
  for (const override of [{ GITHUB_REPOSITORY: 'fork/yamalverse' }, { GITHUB_REF: 'refs/tags/main' },
    { GITHUB_EVENT_NAME: 'pull_request_target' }, { GITHUB_REF_PROTECTED: 'false' }, { GITHUB_ACTIONS: '' }]) {
    assert.throws(() => planRefresh(digest, { ...env, ...override }), /protected main/);
  }
});

test('staging config forbids alternate routes, builds, bindings and CI credentials on disk', async () => {
  const config = JSON.parse(await readFile(new URL('../wrangler.staging.jsonc', import.meta.url), 'utf8'));
  verifyStagingConfig(config, ['.env']);
  verifyStagingConfig(config, [], true);
  for (const filename of ['.env', '.env.production', '.dev.vars', '.dev.vars.staging']) {
    assert.throws(() => verifyStagingConfig(config, [filename], true), /Unsafe staging/);
  }
  for (const override of [{ account_id: 'unexpected' }, { name: 'other' }, { route: 'example.com/*' },
    { env: {} }, { build: { command: 'npm run build' } }, { preview_urls: true }, { triggers: {} },
    { services: [{ ...config.services[0], environment: 'production' }] },
    { vars: { ...config.vars, EXTRA: 'test' } }, { assets: { ...config.assets, run_worker_first: false } },
    { assets: { ...config.assets, directory: '.' } }]) {
    assert.throws(() => verifyStagingConfig({ ...config, ...override }, [], true), /Unsafe staging/);
  }
});

test('only the configured staging account and exact existing workers.dev host can receive a release', async () => {
  const env = { CLOUDFLARE_ACCOUNT_ID: 'a'.repeat(32), CLOUDFLARE_API_TOKEN: 'test-api-token' };
  const clean = ciWranglerEnv({ ...env, PATH: 'bin', HOME: 'home', GH_TOKEN: 'no', NODE_OPTIONS: 'no',
    CLOUDFLARE_API_BASE_URL: 'https://example.org', WRANGLER_LOG: 'debug', CLOUDFLARE_API_KEY: 'no' });
  assert.deepEqual(clean, { ...env, PATH: 'bin', HOME: 'home' });
  const url = 'https://yamalverse-staging.thiernolad.workers.dev';
  const target = { name: 'yamalverse-staging', references: { domains: [] },
    subdomain: { url, enabled: true, previews_enabled: false } };
  let request;
  const origin = await ciStagingOrigin(env, async (path, options) => {
    request = { path, options };
    return Response.json({ success: true, result: target });
  });
  assert.equal(origin, url);
  assert.equal(request.path, 'https://api.cloudflare.com/client/v4/accounts/' + env.CLOUDFLARE_ACCOUNT_ID +
    '/workers/workers/yamalverse-staging');
  assert.equal(request.options.redirect, 'error');
  assert.deepEqual(request.options.headers, { authorization: 'Bearer test-api-token' });
  for (const override of [{ CLOUDFLARE_ACCOUNT_ID: '../other' }, { CLOUDFLARE_API_TOKEN: '' }]) {
    await assert.rejects(ciStagingOrigin({ ...env, ...override }, () => assert.fail()), /invalid staging/);
  }
  for (const override of [{ name: 'other' }, { references: {} }, { references: { domains: ['example.com'] } },
    { routes: ['example.com/*'] }, { references: { domains: [], routes: ['example.com/*'] } },
    { subdomain: { ...target.subdomain, url: url + '.example.com' } },
    { subdomain: { ...target.subdomain, enabled: false } },
    { subdomain: { ...target.subdomain, previews_enabled: true } }]) {
    await assert.rejects(ciStagingOrigin(env, async () =>
      Response.json({ success: true, result: { ...target, ...override } })), /isolated staging/);
  }
  await assert.rejects(ciStagingOrigin(env, () => { throw new Error(env.CLOUDFLARE_API_TOKEN); }),
    /^Error: Cannot confirm the isolated staging Worker$/);
});

test('only the protected publish command receives the token; the cache records successful checks only', async () => {
  const read = name => readFile(new URL('../.github/workflows/refresh-' + name + '.yml', import.meta.url), 'utf8');
  const workflow = await read('post-match');
  const [caller, stage] = workflow.split('  cloudflare:')[1].split('  comparisons:')[0].split('  stage:');
  assert.match(caller, /needs: reconcile/);
  assert.match(caller, /!inputs.video_match && vars.CF_AUTO_REBUILD == 'true'/);
  assert.match(caller, /needs.reconcile.outputs.revision/);
  assert.match(caller, /force: \$\{\{ inputs.force == true \}\}/);
  const job = await read('cloudflare');
  assert.match(job, /workflow_dispatch:/);
  assert.match(job, /workflow_call:/);
  assert.match(job, /if: github.ref == 'refs\/heads\/main'/);
  assert.match(job, /ref: \$\{\{ inputs.revision \|\| github.sha \}\}/);
  assert.match(job, /lookup-only: true/);
  const action = await readFile(new URL('../.github/actions/refresh-cloudflare/action.yml', import.meta.url), 'utf8');
  assert.doesNotMatch(job + caller + stage + action, /contents: write|secrets: inherit|upload-artifact|SERVICE_ROLE|CRON_SECRET/);
  assert.doesNotMatch(job + caller + action, /CLOUDFLARE_API_TOKEN|rehearse\.mjs ci/);
  for (const [, use] of (job + workflow + action).matchAll(/uses: (\S+)/g)) {
    if (['./.github/actions/refresh-cloudflare', './.github/workflows/refresh-cloudflare.yml'].includes(use)) continue;
    assert.match(use, /^actions\/[a-z/-]+@[a-f\d]{40}$/);
  }
  assert.match(action, /npm ci --ignore-scripts[^]*npm run cf:build[^]*npm run cf:stage:check[^]*\.mjs verify/);
  assert.match(job, /inputs.revision != '' && vars.CF_AUTO_REBUILD == 'true' && vars.CF_AUTO_STAGE == 'true'/);
  assert.match(job, /\.mjs check[^]*actions\/refresh-cloudflare[^]*actions\/cache\/save[^]*yv-cf-check-v1-/);
  assert.match(stage, /needs: \[reconcile, cloudflare\]/);
  assert.match(stage, /github.ref_protected[^]*vars.CF_AUTO_STAGE == 'true' && needs.cloudflare.outputs.stage_digest != ''/);
  assert.match(stage, /environment: cloudflare-staging/);
  assert.match(stage, /actions\/refresh-cloudflare[^]*secrets.CLOUDFLARE_API_TOKEN \}\}\s+run: node --experimental-strip-types scripts\/rehearse\.mjs ci[^]*actions\/cache\/save[^]*yv-cf-stage-v1-/);
  assert.equal(workflow.match(/secrets.CLOUDFLARE_API_TOKEN/g).length, 1);
  assert.doesNotMatch(stage, /always\(\)|continue-on-error/);
  const pitch = await read('top-right');
  assert.match(pitch, /refresh-scheduled\.mjs top-right[^]*prepare-pitch\.mjs export[^]*actions\/cache\/save@[a-f\d]{40}[^]*path: \.yv-pitch\.json\s+key: yv-pitch-v1-\$\{\{ github.run_id \}\}-\$\{\{ github.run_attempt \}\}/);
  for (const source of [job, action]) {
    assert.match(source, /actions\/cache\/restore@[a-f\d]{40}[^]*path: \.yv-pitch\.json\s+key: yv-pitch-v1-latest\s+restore-keys: yv-pitch-v1-\s+fail-on-cache-miss: true/);
  }
  assert.ok(job.indexOf('.yv-pitch.json') < job.indexOf('refresh-cloudflare.mjs check'));
  assert.ok(action.indexOf('.yv-pitch.json') < action.indexOf('npm ci'));
  const paths = source => [...source.matchAll(/path: (\S+)/g)].map(m => m[1]);
  assert.deepEqual(paths(pitch), ['.yv-pitch.json']);
  assert.deepEqual(paths(job), ['.yv-cloudflare-check', '.yv-pitch.json', '.yv-cloudflare-check']);
  assert.deepEqual(paths(stage), ['.yv-cloudflare-check']);
  assert.deepEqual(paths(action), ['.yv-pitch.json']);
});
