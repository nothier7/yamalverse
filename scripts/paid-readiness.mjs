import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// Workers Standard, USD. https://developers.cloudflare.com/workers/platform/pricing/
const million = 1_000_000;
const cents = value => Number(value.toFixed(2));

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
  if (rows.some(r => r.outcome !== 'ok' || !Number.isFinite(r.cpuMs) || r.cpuMs < 0 ||
      !(r.targetMs === 7 && r.limitMs === 10 || r.targetMs === 1000 && r.limitMs === 2000))) {
    throw Error('Missing, failed or unrecognized CPU sample');
  }
  // staging-metrics only grants the render budget to the verified uncached pair.
  const dynamic = rows.filter(row => row.limitMs === 2000);
  const fast = rows.filter(row => row.limitMs === 10);
  if (dynamic.length !== 2 || dynamic[0].path !== dynamic[1].path ||
      dynamic[0].round !== 'first' || dynamic[1].round !== 'repeat' ||
      reports[0].rows.some(row => row.limitMs !== 10)) throw Error('Expected one paid render control pair');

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
