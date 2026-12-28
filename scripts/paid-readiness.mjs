import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// Workers Standard, USD. https://developers.cloudflare.com/workers/platform/pricing/
const million = 1_000_000;
const cents = value => Number(value.toFixed(2));
const control = '/top-right-lamine?season=2025&league=La+Liga&chart=radar&minutes=900&pair=progression';

function validSample(row, legacy) {
  if (!row || row.outcome !== 'ok' || !Number.isFinite(row.cpuMs) || row.cpuMs < 0 ||
      typeof row.path !== 'string' || !row.path.startsWith('/') ||
      !(Number.isSafeInteger(row.round) && row.round >= 0 || ['first', 'repeat', 'cold', 'expiry'].includes(row.round))) {
    return false;
  }
  const { path, targetMs, limitMs, home, scheduleCheck } = row;
  if (path === control) return targetMs === 1000 && limitMs === 2000;
  if (legacy) return targetMs === 7 && limitMs === 10;
  if (home !== undefined && (path !== '/' || !['live', 'cache', 'background'].includes(home))) return false;
  if (path === '/_yv-profile/refresh' || home === 'live') {
    return targetMs === 25 && limitMs === 25 &&
      ['parse', 'build-digest', 'isolate-digest'].includes(scheduleCheck);
  }
  return targetMs === 10 && limitMs === 10 && scheduleCheck === undefined;
}

function monthly(requests, cpuMs) {
  const requestOverage = Math.max(0, requests - 10 * million) * 0.30 / million;
  const cpuOverage = Math.max(0, cpuMs - 30 * million) * 0.02 / million;
  return { cpuMs: Math.round(cpuMs), baseUsd: 5, requestOverageUsd: cents(requestOverage),
    cpuOverageUsd: cents(cpuOverage), totalUsd: cents(5 + requestOverage + cpuOverage) };
}

// Accept the two summary lines from a single --paid run, never raw ray logs.
export function projectPaid(stdout, requests, dynamicFraction) {
  if (!Number.isSafeInteger(requests) || requests < 0 ||
      !Number.isFinite(dynamicFraction) || dynamicFraction < 0 || dynamicFraction > 1) {
    throw Error('Expected monthly Worker requests and a dynamic fraction between 0 and 1');
  }
  const reports = stdout.split(/\r?\n/).filter(line => /^\s*\{\s*"metrics"\s*:/.test(line))
    .map(line => JSON.parse(line).metrics);
  if (reports.length !== 2 || reports.some(m => m?.missing !== 0 || !Array.isArray(m.rows) || !m.rows.length)
      || reports[1].rows.length !== 10) throw Error('Expected complete standard and custom metrics');

  const rows = reports.flatMap(report => report.rows);
  // An older rehearsal may be re-priced, but never mix policy versions.
  const legacy = rows[0]?.targetMs === 7;
  if (rows.some(row => !validSample(row, legacy))) {
    throw Error('Missing, failed or unrecognized CPU sample');
  }
  // staging-metrics only grants the render budget to the verified uncached pair.
  const dynamic = rows.filter(row => row.limitMs === 2000);
  const fast = rows.filter(row => row.limitMs !== 2000);
  if (dynamic.length !== 2 || dynamic[0].path !== dynamic[1].path ||
      dynamic[0].round !== 'first' || dynamic[1].round !== 'repeat' ||
      reports[0].rows.some(row => row.limitMs === 2000) ||
      reports[1].rows.some(row => row.limitMs === 25)) throw Error('Expected one paid render control pair');

  const mean = group => group.reduce((sum, row) => sum + row.cpuMs, 0) / group.length;
  const mix = (a, b) => requests * ((1 - dynamicFraction) * a + dynamicFraction * b);
  const fastMs = mean(fast), renderMs = mean(dynamic);
  return {
    requests, dynamicFraction,
    samples: { fast: fast.length, fastMeanMs: fastMs, render: dynamic.length, renderMeanMs: renderMs,
      outsideTarget: rows.filter(r => r.cpuMs >= r.targetMs).length,
      aboveCeiling: rows.filter(r => r.cpuMs > r.limitMs).length },
    estimate: monthly(requests, mix(fastMs, renderMs)),
    // Allow for truncated CPU and a heavier mix of cold renders. Not a cap.
    stress: monthly(requests, mix(fastMs + 1, Math.max(...dynamic.map(r => r.cpuMs)) + 1)),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  try {
    if (args.length !== 2 || args.some(arg => !arg.trim())) throw Error();
    console.log(JSON.stringify(projectPaid(readFileSync(0, 'utf8'), Number(args[0]), Number(args[1])), null, 2));
  } catch {
    console.error('Expected monthly Worker request count, render fraction (0–1), and both complete --paid metrics lines on stdin.');
    process.exitCode = 1;
  }
}
