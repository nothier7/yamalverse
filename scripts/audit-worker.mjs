import fs from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseEnv } from 'node:util';
import { brotliDecompressSync, gunzipSync } from 'node:zlib';

export const publicKeys = ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'NEXT_PUBLIC_CF_WEB_ANALYTICS_TOKEN', 'NEXT_PUBLIC_HOSTING_PLATFORM'];
const privateName = /(?:^|_)(?:KEY|SECRET|TOKEN|PASSWORD|PASSWD|CREDENTIALS?|DATABASE_URL|DB_URL|DSN|PAT)$/i;
const envFile = /^\.(?:env|dev\.vars)(?:\.|$)/i;
const privateFile = /^(?:\.env.*|\.dev\.vars.*|\.git|\.npmrc|\.netrc|\.ssh|id_rsa|id_ed25519|.+\.(?:pem|key|pfx|p12))$/i;
const credential = /\b(?:sb_secret_|sk-(?:proj-|svcacct-)?|(?:sk|rk|rkcs)_(?:live|test)_|whsec_|pk_live_|gh[pousr]_)[a-zA-Z0-9_-]{16,}|-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/;
class AuditError extends Error {}

export function renderWorkerEnv(env) {
  const settings = Object.fromEntries(publicKeys.map(key => [key, env[key]]));
  return 'export const production = ' + JSON.stringify(settings) + ';\n' +
    'export const development = production, test = production;\n';
}

// Never evaluate a generated module. Reconstruct the public-only representation
// and reject extra exports, private settings or stale development/test contents.
function checkModule(scan) {
  const path = '.open-next/cloudflare/next-env.mjs';
  if (!fs.lstatSync(path).isFile()) throw new AuditError('Expected a regular Worker environment module.');
  const source = fs.readFileSync(path, 'utf8');
  const raw = /^export const production = (\{.*\});\n/.exec(source)?.[1];
  const settings = raw && JSON.parse(raw);
  if (settings?.NEXT_PUBLIC_HOSTING_PLATFORM !== 'cloudflare' ||
      !Object.values(settings).every(value => typeof value === 'string') ||
      source !== renderWorkerEnv(settings)) {
    throw new AuditError('Worker environment is not public-only. Rebuild using the Cloudflare wrapper.');
  }
  scan(source, 'Worker environment');
  return settings;
}

function secretScanner() {
  const values = new Set();
  function add(settings) {
    for (const [key, value] of Object.entries(settings)) {
      if (!value || publicKeys.includes(key) || !privateName.test(key)) continue;
      values.add(value);
      values.add(JSON.stringify(value).slice(1, -1));
    }
  }
  add(process.env);
  // Scan each source separately: a lower-priority value may still appear in
  // OpenNext's development or test exports. Never source or execute env files.
  for (const file of fs.readdirSync('.').filter(name => envFile.test(name))) {
    if (!fs.lstatSync(file).isFile()) throw new AuditError('Expected regular local environment files.');
    add(parseEnv(fs.readFileSync(file, 'utf8')));
  }
  return (text, area) => {
    for (const value of values) {
      if (text.includes(value)) throw new AuditError('Private environment value found in ' + area + '.');
    }
    if (credential.test(text)) throw new AuditError('Possible private credential found in ' + area + '.');
    for (const [, payload] of text.matchAll(/eyJ[\w-]+\.(eyJ[\w-]+)\.[\w-]+/g)) {
      if (/"role"\s*:\s*"service_role"/.test(Buffer.from(payload, 'base64url').toString())) {
        throw new AuditError('Service-role token found in ' + area + '.');
      }
    }
  };
}

function scanDirectory(path, area, scan) {
  if (!fs.lstatSync(path).isDirectory()) throw new AuditError('Expected a regular ' + area + ' directory.');
  let files = 0;
  let scripts = 0;
  for (const entry of fs.readdirSync(path, { withFileTypes: true })) {
    const child = join(path, entry.name);
    if (privateFile.test(entry.name)) throw new AuditError('Private file found in ' + area + '.');
    scan(entry.name, area);
    if (entry.isDirectory()) {
      const nested = scanDirectory(child, area, scan);
      files += nested.files;
      scripts += nested.scripts;
    } else {
      if (!entry.isFile()) throw new AuditError('Symlink or special file found in ' + area + '.');
      const bytes = fs.readFileSync(child);
      const data = child.endsWith('.gz') ? gunzipSync(bytes) :
        child.endsWith('.br') ? brotliDecompressSync(bytes) : bytes;
      scan(data.toString(), area);
      if (data.length && /\.[cm]?js$/.test(child)) scripts++;
      files++;
    }
  }
  return { files, scripts };
}

function audit(includeArtifacts, directory = '.wrangler/dry-run') {
  try {
    const scan = secretScanner();
    const settings = checkModule(scan);
    if (!includeArtifacts) return settings;
    const worker = scanDirectory(directory, 'Worker bundle', scan);
    const assets = scanDirectory('.open-next/assets', 'static assets', scan);
    if (!worker.scripts || !assets.files) throw new AuditError('Missing Worker code or static assets.');
    console.info('Worker audit passed:', worker.files, 'bundle files and', assets.files, 'assets checked.');
  } catch (error) {
    // Parsing and filesystem errors may contain the offending values or names.
    if (error instanceof AuditError) throw error;
    throw new AuditError('Cannot read or parse Worker inputs. Check local env files, build and dry-run outputs.');
  }
}

export function verifyWorkerEnv() {
  return audit(false);
}

export function auditWorker(directory) {
  audit(true, directory);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    auditWorker();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
