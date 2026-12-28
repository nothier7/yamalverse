import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { projectPaid } from './paid-readiness.mjs';
import { joinInvocations } from './staging-metrics.mjs';

// Generate both summaries through the real staging scorer, including the
// progression control. The repeated 4000 ms wall time must never be billed.
function rehearsal(fast = 2, render = [400, 200], live = false) {
  const control = '/top-right-lamine?season=2025&league=La+Liga&chart=radar&minutes=900&pair=progression';
  return [['/'], ['/a', '/b', '/c', control, '/d']].map((paths, suite) => {
    const dynamic = paths.flatMap((path, i) => ['first', 'repeat'].map((round, j) => ({
      path, round, ray: { id: String(i * 2 + j) }, status: 200, prebuilt: path !== control, ok: true,
    })));
    if (!suite && live) {
      Object.assign(dynamic[0], { home: 'live', scheduleCheck: 'parse' });
      dynamic.push({ path: '/_yv-profile/refresh', round: 'cold', status: 204, ok: true,
        ray: { id: '2' }, scheduleCheck: 'build-digest' });
    }
    const events = dynamic.map(({ ray, prebuilt }, i) => ({ $metadata: { rayId: ray.id }, $workers: {
      scriptName: 'yamalverse-staging', eventType: 'fetch', outcome: 'ok', wallTimeMs: 4000,
      cpuTimeMs: !suite && live ? [25, 10, 26][i] : prebuilt ? fast : render[i % 2],
    } }));
    return { metrics: joinInvocations({ custom: suite === 1, results: [], dynamic }, events, { paid: true }) };
  });
}

const lines = reports => reports.map(r => JSON.stringify(r)).join('\n');

test('published 15 million requests at 7 ms example costs $8; over-target samples stay visible', () => {
  const reports = rehearsal(7);
  for (const { metrics } of reports) {
    for (const row of metrics.rows) if (row.limitMs === 10) row.targetMs = 7;
  }
  const result = projectPaid(lines(reports), 15_000_000, 0);
  assert.deepEqual(result.estimate, { cpuMs: 105_000_000, baseUsd: 5, requestOverageUsd: 1.5,
    cpuOverageUsd: 1.5, totalUsd: 8 });
  assert.equal(result.samples.outsideTarget, 10);
});

const withLiveChecks = () => rehearsal(2, [400, 200], true);

test('live checks stay in the fast mean; exact targets count as misses, not overruns', () => {
  const reports = withLiveChecks();
  const result = projectPaid(lines(reports), 1_000_000, 0);
  assert.deepEqual(result.samples, { fast: 11, fastMeanMs: 7, render: 2, renderMeanMs: 300,
    outsideTarget: 3, aboveCeiling: 1 });
  assert.equal(result.estimate.cpuMs, 7_000_000);
  reports[0].metrics.rows[0].scheduleCheck = 'isolate-digest';
  assert.equal(projectPaid(lines(reports), 1_000_000, 0).stress.cpuMs, 8_000_000);
});

test('reject mixed policy versions, unverified refreshes and relabelled control paths', () => {
  for (const edit of [
    rows => { rows[0].home = 'cache'; },
    rows => { delete rows[0].home; },
    rows => { rows[0].scheduleCheck = 'unverified'; },
    rows => { rows[0].path = '/other'; },
    rows => { rows[0].limitMs = 10; },
    rows => { rows[1].targetMs = 7; },
    rows => { delete rows[2].scheduleCheck; },
    rows => { rows[2].path = '/'; },
    rows => { rows[2] = null; },
  ]) {
    const reports = withLiveChecks();
    edit(reports[0].metrics.rows);
    assert.throws(() => projectPaid(lines(reports), 1, 0), /CPU sample/);
  }
  const reports = withLiveChecks();
  for (const row of reports[1].metrics.rows.slice(6, 8)) row.path = '/other';
  assert.throws(() => projectPaid(lines(reports), 1, 0), /CPU sample/);
});

test('traffic mix is explicit; neither raw sample frequency nor wall time predicts spend', () => {
  const input = 'Worker startup: 400 ms\n{"dynamic":[]}\n' + lines(rehearsal());
  const result = projectPaid(input, 10_000_000, 0.02);
  assert.deepEqual(result.samples, { fast: 10, fastMeanMs: 2, render: 2, renderMeanMs: 300,
    outsideTarget: 0, aboveCeiling: 0 });
  assert.equal(result.estimate.cpuMs, 79_600_000);
  assert.equal(result.estimate.totalUsd, 5.99);
  assert.equal(result.stress.cpuMs, 109_600_000);
  assert.equal(projectPaid(input, 10_000_000, 0.1).estimate.totalUsd, 10.76);
  assert.equal(projectPaid(input, 100_000, 1).estimate.totalUsd, 5);
  assert.equal(projectPaid(input, 0, 0).estimate.totalUsd, 5);
  assert.equal(projectPaid(lines(rehearsal(14)), 1, 0).samples.aboveCeiling, 10);
});

test('refuse partial, combined, unsuccessful or incorrectly classified samples and invalid assumptions', () => {
  for (const edit of [
    reports => reports.shift(),
    reports => reports.push(...reports),
    reports => reports[1].metrics.rows.pop(),
    reports => { reports[0].metrics.missing = 1; },
    reports => { reports[1].metrics.rows[6].cpuMs = null; },
    reports => { reports[1].metrics.rows[6].outcome = 'exceededCpu'; },
    reports => { reports[1].metrics.rows[7].round = 'first'; },
  ]) {
    const reports = rehearsal();
    edit(reports);
    assert.throws(() => projectPaid(lines(reports), 1, 0));
  }
  for (const args of [[-1, 0], [1.1, 0], [1, -1], [1, 1.01], [1, NaN], [1]]) {
    assert.throws(() => projectPaid(lines(rehearsal()), ...args));
  }
});

test('CLI consumes metrics on stdin and never echoes malformed input', () => {
  const run = input => spawnSync(process.execPath, ['scripts/paid-readiness.mjs', '1000000', '0.01'],
    { encoding: 'utf8', input });
  const ok = run(lines(rehearsal()));
  assert.equal(ok.status, 0);
  assert.equal(JSON.parse(ok.stdout).estimate.totalUsd, 5);
  const bad = run('{"metrics":secret-value');
  assert.equal(bad.status, 1);
  assert.doesNotMatch(bad.stderr + bad.stdout, /secret-value/);
});
