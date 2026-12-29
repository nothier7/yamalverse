import fs from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseEnv } from 'node:util';
import { brotliDecompressSync, gunzipSync } from 'node:zlib';

export const publicKeys = ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'NEXT_PUBLIC_CF_WEB_ANALYTICS_TOKEN', 'NEXT_PUBLIC_GA_MEASUREMENT_ID', 'NEXT_PUBLIC_HOSTING_PLATFORM'];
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
  if (!fs.lstatSync('.open-next').isDirectory() || !fs.lstatSync('.open-next/cloudflare').isDirectory() ||
      !fs.lstatSync(path).isFile()) throw new AuditError('Expected a regular Worker environment module.');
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
      scan(data.toString(), area, child);
      if (data.length && /\.[cm]?js$/.test(child)) scripts++;
      files++;
    }
  }
  return { files, scripts };
}

function audit(inspect) {
  try {
    return inspect(secretScanner());
  } catch (error) {
    // Parsing and filesystem errors may contain the offending values or names.
    if (error instanceof AuditError) throw error;
    throw new AuditError('Cannot read or parse Worker inputs. Check local env files, build and dry-run outputs.');
  }
}

export function verifyWorkerEnv() {
  return audit(checkModule);
}

export function auditWorker(directory = '.wrangler/dry-run') {
  audit(scan => {
    checkModule(scan);
    const worker = scanDirectory(directory, 'Worker bundle', scan);
    const assets = scanDirectory('.open-next/assets', 'static assets', scan);
    if (!worker.scripts || !assets.files) throw new AuditError('Missing Worker code or static assets.');
    console.info('Worker audit passed:', worker.files, 'bundle files and', assets.files, 'assets checked.');
  });
}

// Match auto-release.yml's artifact allowlist, not the entire OpenNext tree.
// Wrangler drops unused source and metadata, so its dry-run alone isn't enough.
export function auditTransferInputs() {
  audit(scan => {
    const { NEXT_PUBLIC_GA_MEASUREMENT_ID: measurementId } = checkModule(scan);
    const area = 'Worker transfer';
    // Next freezes public variables into browser JS at build time. The Worker
    // environment, server bundle and source maps cannot prove what visitors get.
    const mismatch = 'GA4 browser bundle does not match production settings.';
    let matched = false;
    function inspect(text, area, path) {
      scan(text, area);
      if (!measurementId || !path?.startsWith('.open-next/assets/_next/static/chunks/') ||
          !path.endsWith('.js') || !text.includes('https://www.googletagmanager.com/gtag/js?id=')) return;
      const ids = text.match(/(?<![\w-])G-[A-Z0-9]{10}(?![\w-])/g);
      if (!ids || ids.some(id => id !== measurementId)) throw new AuditError(mismatch);
      matched = true;
    }
    for (const dir of ['.build', 'cloudflare', 'middleware', 'assets']) {
      if (!scanDirectory(join('.open-next', dir), area, inspect).files) throw new AuditError('Empty Worker transfer directory.');
    }
    if (measurementId && !matched) throw new AuditError(mismatch);
    const server = 'server-functions/default/';
    const og = server + 'node_modules/next/dist/compiled/@vercel/og/';
    for (const file of ['worker.js', 'graphic-files.txt', 'charts.json', 'pages.json', 'release.json',
      server + 'handler.mjs', og + 'yoga.wasm', og + 'resvg.wasm', og + 'Geist-Regular.ttf.bin']) {
      // A regular leaf can still be reached through a symlinked parent.
      let path = '.open-next';
      for (const part of file.split('/')) {
        if (!fs.lstatSync(path).isDirectory()) throw new AuditError('Expected a regular Worker transfer directory.');
        path = join(path, part);
      }
      if (!fs.lstatSync(path).isFile()) throw new AuditError('Expected a regular Worker transfer file.');
      const data = fs.readFileSync(path);
      if (!data.length) throw new AuditError('Empty Worker transfer file.');
      scan(data.toString(), area);
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    auditWorker();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
