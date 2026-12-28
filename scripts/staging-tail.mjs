import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { stripVTControlCharacters } from 'node:util';

const worker = 'yamalverse-staging';
const versionId = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

export function deployedVersion(output) {
  const ids = [...stripVTControlCharacters(output).matchAll(/^\s*Current Version ID:\s*(\S+)\s*$/gm)];
  if (ids.length === 1 && versionId.test(ids[0][1])) return ids[0][1];
}

// Wrangler prints one indented JSON document per invocation. Retain only
// timing data; a tail can contain cookies, authorization and application logs.
export function tailCollector() {
  let buffer = '', document = '';
  const records = [];
  const counts = { overloads: 0, rejected: 0, malformed: 0 };
  function accept(value) {
    if (value?.event?.type === 'overload') {
      counts.overloads++;
      return;
    }
    const version = value?.scriptVersion?.id;
    const header = value?.event?.request?.headers?.['cf-ray'];
    const ray = typeof header === 'string' && /^([a-f0-9]{16,32})(?:-[a-z]{3})?$/i.exec(header);
    if (!ray || value.scriptName !== worker || value.truncated ||
        typeof version !== 'string' || !versionId.test(version) ||
        !Number.isFinite(value.cpuTime) || value.cpuTime < 0 ||
        !Number.isFinite(value.wallTime) || value.wallTime < 0 ||
        typeof value.outcome !== 'string' || records.length >= 1000) {
      counts.rejected++;
      return;
    }
    records.push({ version, metric: {
      $metadata: { rayId: ray[1].toLowerCase() },
      $workers: { scriptName: worker, eventType: 'fetch', outcome: value.outcome,
        cpuTimeMs: value.cpuTime, wallTimeMs: value.wallTime },
    } });
  }
  return {
    push(chunk) {
      buffer += chunk;
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop();
      for (const line of lines) {
        // Only outer braces begin in column zero in Wrangler's JSON output.
        if (line.startsWith('{')) document = '';
        else if (!document) continue;
        document += line + '\n';
        if (document.length > 1_048_576) {
          counts.malformed++;
          document = '';
          continue;
        }
        if (line === '}' || (line.startsWith('{') && line.endsWith('}'))) {
          try { accept(JSON.parse(document)); } catch { counts.malformed++; }
          document = '';
        }
      }
      if (buffer.length > 1_048_576) {
        counts.malformed++;
        buffer = document = '';
      }
    },
    diagnostics: () => ({ ...counts, received: records.length }),
    version(ray) {
      const matches = records.filter(r => r.metric.$metadata.rayId === ray);
      return matches.length === 1 ? matches[0].version : undefined;
    },
    events(version) {
      return records.filter(r => r.version === version).map(r => r.metric);
    },
  };
}

// A suspended host or a clock change can skip a refresh and both deadlines.
// Never count the resulting late requests as a normal cache expiry.
export async function waitForRound(deadline, check, now = Date.now, wait = delay) {
  const tolerance = 15_000;
  const invalid = () => { throw Error('Staging clock jumped or host slept. Discard this run and repeat with the host awake.'); };
  let time = now();
  while (time < deadline) {
    const duration = Math.min(30_000, deadline - time);
    await wait(duration);
    const next = now();
    if (next < time || Math.abs(next - time - duration) > tolerance) invalid();
    time = next;
  }
  if (time > deadline + tolerance) invalid();
  await check();
  if (now() < deadline || now() > deadline + tolerance) invalid();
}

export function startStagingTail(wrangler, env, start = spawn, wait = delay) {
  let child, stream, closed, restarts = 0;
  function connect() {
    stream = tailCollector();
    const proc = start(wrangler, ['tail', worker, '--format', 'json'], {
      env, stdio: ['ignore', 'pipe', 'ignore'], timeout: 15 * 60_000,
    });
    child = proc;
    closed = false;
    const ended = () => { if (proc === child) closed = true; };
    proc.on('error', ended);
    proc.on('close', ended);
    proc.stdout.setEncoding('utf8').on('data', stream.push).on('end', ended);
  }
  connect();
  function disconnect() {
    child.stdout.off('data', stream.push);
    if (child.exitCode === null && !child.killed) child.kill('SIGTERM');
  }
  const stop = () => {
    process.off('exit', stop);
    disconnect();
  };
  process.once('exit', stop);
  async function gateVersion(ray, expected) {
    if (!ray) return;
    for (let i = 0; i < 20 && !closed; i++) {
      const version = stream.version(ray);
      if (version) {
        if (expected && expected !== version) throw Error('Gate and deployed Worker versions disagree.');
        return version;
      }
      await wait(250);
    }
  }
  return {
    stop,
    async reader(ray, deployed) {
      const version = await gateVersion(ray, deployed);
      if (!version) return;
      const confirmed = [stream];
      console.log('Staging CPU source: live tail, version', version);
      return {
        version, events: () => confirmed.flatMap(session => session.events(version)),
        diagnostics() {
          const totals = { overloads: 0, malformed: 0, rejected: 0, received: 0 };
          for (const session of confirmed) {
            for (const [name, count] of Object.entries(session.diagnostics())) totals[name] += count;
          }
          return { ...totals, closed, restarts };
        },
        async confirm(probe) {
          if (!closed && await gateVersion(await probe(), version)) return;
          console.warn('Staging tail lost between rounds. Reconnecting before timed probes.');
          disconnect();
          restarts++;
          connect();
          await wait(2000);
          if (await gateVersion(await probe(), version)) {
            confirmed.push(stream);
            return;
          }
          // Retain earlier verified rays for REST reconciliation. Never accept
          // output from a new session which did not confirm the same version.
          disconnect();
          closed = true;
          console.warn('Unable to confirm live tail. Missing CPU evidence requires Workers Logs.');
        },
      };
    },
  };
}
