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

export function startStagingTail(wrangler, env) {
  const stream = tailCollector();
  const child = spawn(wrangler, ['tail', worker, '--format', 'json'], {
    env, stdio: ['ignore', 'pipe', 'ignore'], timeout: 15 * 60_000,
  });
  child.on('error', () => {}); // No matching gate will select the REST reader.
  child.stdout.setEncoding('utf8').on('data', stream.push);
  const stop = () => {
    process.off('exit', stop);
    if (child.exitCode === null && !child.killed) child.kill('SIGTERM');
  };
  process.once('exit', stop);
  return {
    stop,
    async reader(ray, deployed) {
      if (!ray) return;
      for (let i = 0; i < 20; i++) {
        const version = stream.version(ray);
        if (version) {
          if (deployed && deployed !== version) throw new Error('Gate and deployed Worker versions disagree.');
          console.log('Staging CPU source: live tail, version', version);
          return { version, events: () => stream.events(version), diagnostics: stream.diagnostics };
        }
        await delay(250);
      }
    },
  };
}
